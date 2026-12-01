import type { Application } from 'express';
import type { ApiOptions, AuthenticatedRequest, HttpResponse } from '../types/http.js';
import type { UserData } from '../types/user.js';
import type UserService = require('../services/UserService.js');
import User = require('../models/User.js');
import bcrypt = require('bcrypt');
import passport = require('passport');
import jwt = require('jsonwebtoken');
import crypto = require('crypto');
import moment = require('moment');

import sendgrid = require('@sendgrid/mail');
import fs = require('fs');
import paths = require('../paths.js');

import logger = require('../log.js');
import util = require('../util.js');
import { wrapAsync } from '../util.js';
import { wrapAuthenticated, clientIp, requiredConfig, HttpError } from './http.js';
import * as validation from './validation.js';
import ServiceFactory = require('../services/ServiceFactory.js');
const configService = ServiceFactory.configService();
const appName = configService.getValue('appName');

let userService: UserService;

function hashPassword(password: string, rounds: number): Promise<string> {
    return new Promise((resolve, reject) => {
        bcrypt.hash(password, rounds, function(err, hash) {
            if(err) {
                return reject(err);
            }

            return resolve(hash);
        });
    });
}

function sendEmail(address: string, subject: string, email: string) {
    const message = {
        to: address,
        from: 'Doomtown Online <noreply@doomtown.online>',
        subject: subject,
        text: email
    };

    return sendgrid.send(message).catch(err => {
        logger.error('Unable to send email', err);
    });
}

function validateUserName(username: string | undefined) {
    if(!username) {
        return 'You must specify a username';
    }

    if(username.length < 3 || username.length > 15) {
        return 'Username must be at least 3 characters and no more than 15 characters long';
    }

    if(!username.match(/^[A-Za-z0-9_-]+$/)) {
        return 'Usernames must only use the characters a-z, 0-9, _ and -';
    }

    return undefined;
}

function validateEmail(email: string | undefined) {
    if(!email) {
        return 'You must specify an email address';
    }

    if(!email.match(/^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/)) {
        return 'Please enter a valid email address';
    }

    return undefined;
}

function validatePassword(password: string | undefined) {
    if(!password) {
        return 'You must specify a password';
    }

    if(password.length < 6) {
        return 'Password must be at least 6 characters';
    }

    return undefined;
}

function writeFile(path: string, data: Buffer, opts: BufferEncoding = 'utf8'): Promise<void> {
    return new Promise((resolve, reject) => {
        fs.writeFile(paths.resolve(path), data, opts, (err) => {
            if(err) {
                return reject(err);
            }

            resolve();
        });
    });
}

export function init(server: Application, options: ApiOptions) {
    userService = ServiceFactory.userService(options.db, configService);
    const banlistService = ServiceFactory.banlistService(options.db);
    const emailKey = configService.getValue('emailKey');

    if(emailKey) {
        sendgrid.setApiKey(emailKey);
    }

    server.post('/api/account/register', wrapAsync(async (req, res, _next) => {
        const body = validation.read(validation.credentials, req.body);
        // TODO M2 This is temporary code to disable registering for TEST server
        if(process.env.TEST === 'true') {
            const registerMessage = 'This is TEST server for the Doomtown Online and public registration is disabled. If you want to participate on the project, ' +
                'first see https://github.com/townteki/townsquare for contributing options.';
            res.send({ success: false, message: registerMessage });
            return;
        }
        let message = validateUserName(body.username);
        if(message) {
            res.send({ success: false, message: message });

            return;
        }

        message = validateEmail(body.email);
        if(message) {
            res.send({ success: false, message: message });
            return;
        }

        message = validatePassword(body.password);
        if(message) {
            res.send({ success: false, message: message });
            return;
        }

        if(!body.username || !body.email || !body.password) {
            return;
        }
        let user = await userService.getUserByEmail(body.email);
        if(user) {
            res.send({ success: false, message: 'An account with that email already exists, please use another' });

            return;
        }

        user = await userService.getUserByUsername(body.username);
        if(user) {
            res.send({ success: false, message: 'An account with that name already exists, please choose another' });

            return;
        }

        const domain = body.email.substring(body.email.lastIndexOf('@') + 1);

        const emailBlockKey = configService.getValue('emailBlockKey');
        if(emailBlockKey) {
            try {
                const response = await util.httpRequest(`http://check.block-disposable-email.com/easyapi/json/${emailBlockKey}/${domain}`);
                const answer: unknown = JSON.parse(response);
                if(!validation.isRecord(answer)) {
                    throw new TypeError('Invalid provider response');
                }

                if(answer.request_status !== 'success') {
                    logger.warn('Failed to check email address', answer);
                }

                if(answer.domain_status === 'block') {
                    logger.warn('Blocking', domain, 'from registering the account', body.username);
                    res.send({ success: false, message: 'One time use email services are not permitted on this site.  Please use a real email address' });

                    return;
                }
            } catch(err) {
                logger.warn('Could not valid email address', domain, err);
            }
        }

        const passwordHash = await hashPassword(body.password, 10);

        const requireActivation = configService.getValue('requireActivation');

        const newUser: UserData = {
            password: passwordHash,
            registered: new Date(),
            username: body.username,
            email: body.email,
            enableGravatar: body.enableGravatar,
            verified: !requireActivation
        };

        if(requireActivation) {
            const expiration = moment().add(7, 'days');
            const formattedExpiration = expiration.format('YYYYMMDD-HH:mm:ss');
            const hmac = crypto.createHmac('sha512', requiredConfig(configService, 'hmacSecret'));

            const activationToken = hmac.update(`ACTIVATE ${body.username} ${formattedExpiration}`).digest('hex');
            newUser.activationToken = activationToken;
            newUser.activationTokenExpiry = formattedExpiration;
        }

        const ip = clientIp(req);
        if(!ip) {
            return res.send({ success: false, message: 'An error occurred registering your account, please try again later.' });
        }
        try {
            const lookup = await banlistService.getEntryByIp(ip);
            if(lookup) {
                return res.send({ success: false, message: 'An error occurred registering your account, please try again later.' });
            }
        } catch(err) {
            logger.error(err);

            return res.send({ success: false, message: 'An error occurred registering your account, please try again later.' });
        }
        newUser.registerIp = ip;

        const createdUser = await userService.addUser(newUser);
        if(requireActivation) {
            const url = `${req.protocol}://${req.get('host')}/activation?id=${createdUser._id}&token=${newUser.activationToken}`;
            const emailText = `Hi,\n\nSomeone, hopefully you, has requested an account to be created on ${appName} ( ${req.protocol}://${req.get('host')} ).  If this was you, click this link ${url} to complete the process.\n\n` +
                'If you did not request this please disregard this email.\n' +
                'Kind regards,\n\n' +
                `${appName} team`;

            await sendEmail(createdUser.email, `${appName} - Account activation`, emailText);
        }

        res.send({ success: true, requireActivation: requireActivation });

        await downloadAvatar(createdUser);
    }));

    server.post('/api/account/activate', wrapAsync(async (req, res, _next) => {
        const body = validation.read(validation.activation, req.body);
        if(!body.id || !body.token) {
            return res.send({ success: false, message: 'Invalid parameters' });
        }

        if(!body.id.match(/^[a-f\d]{24}$/i)) {
            return res.send({ success: false, message: 'Invalid parameters' });
        }

        const user = await userService.getUserById(body.id);
        if(!user) {
            res.send({ success: false, message: 'An error occured activating your account, check the url you have entered and try again.' });

            return;
        }

        if(!user.activationToken) {
            logger.error('Got unexpected activate request for user', user.username);

            res.send({ success: false, message: 'An error occured activating your account, check the url you have entered and try again.' });

            return;
        }

        if(isExpiredAccountToken(user.activationTokenExpiry)) {
            res.send({ success: false, message: 'The activation token you have provided has expired.' });

            logger.error('Token expired', user.username);

            return;
        }

        const hmac = crypto.createHmac('sha512', requiredConfig(configService, 'hmacSecret'));
        const resetToken = hmac.update('ACTIVATE ' + user.username + ' ' + user.activationTokenExpiry).digest('hex');

        if(resetToken !== body.token) {
            logger.error('Invalid activation token', user.username, body.token);

            res.send({ success: false, message: 'An error occured activating your account, check the url you have entered and try again.' });

            return;
        }

        await userService.activateUser(user);

        res.send({ success: true });
    }));

    server.post('/api/account/check-username', wrapAsync(async (req, res) => {
        const body = validation.read(validation.usernameBody, req.body);
        const user = await userService.getUserByUsername(body.username);
        if(user) {
            return res.send({ success: true, message: 'An account with that name already exists, please choose another' });
        }

        return res.send({ success: true });
    }));

    server.post('/api/account/logout', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        const body = validation.read(validation.logoutBody, req.body);
        if(!body.tokenId) {
            return res.send({ success: false, message: 'tokenId is required' });
        }

        const session = await userService.getRefreshTokenById(req.user.username, body.tokenId);
        if(!session) {
            return res.send({ success: false, message: 'Error occured logging out' });
        }

        await userService.removeRefreshToken(req.user.username, body.tokenId);

        res.send({ success: true });
    }));

    server.post('/api/account/checkauth', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        const user = await userService.getUserByUsername(req.user.username);
        if(!user) {
            return res.status(401).send({ message: 'Unauthorized' });
        }
        const userDetails = user.getWireSafeDetails();
        userDetails.discord.server = configService.getValue('discordServer');
        userDetails.discord.channel = configService.getValue('discordChannel');
        res.send({ success: true, user: userDetails });
    }));

    server.post('/api/account/login', wrapAsync(async (req, res, _next) => {
        const body = validation.read(validation.credentials, req.body);
        if(!body.username) {
            res.send({ success: false, message: 'Username must be specified' });

            return;
        }

        if(!body.password) {
            res.send({ success: false, message: 'Password must be specified' });

            return;
        }

        const user = await userService.getUserByUsername(body.username);
        if(!user) {
            return res.send({ success: false, message: 'Invalid username/password' });
        }

        if(user.disabled) {
            return res.send({ success: false, message: 'Invalid username/password' });
        }

        let isValidPassword;
        try {
            isValidPassword = await bcrypt.compare(body.password, user.password || '');
        } catch(err) {
            logger.error(err);

            return res.send({ success: false, message: 'There was an error validating your login details.  Please try again later' });
        }

        if(!isValidPassword) {
            return res.send({ success: false, message: 'Invalid username/password' });
        }

        // DTO accepts existing accounts while email verification is unavailable.

        const userObj = user.getWireSafeDetails();
        userObj.discord.server = configService.getValue('discordServer');
        userObj.discord.channel = configService.getValue('discordChannel');

        const authToken = jwt.sign(userObj, requiredConfig(configService, 'secret'), { expiresIn: '5m' });
        const ip = clientIp(req);

        const refreshToken = await userService.addRefreshToken(user.username, authToken, ip);
        if(!refreshToken) {
            return res.send({ success: false, message: 'There was an error validating your login details.  Please try again later' });
        }

        res.send({ success: true, user: userObj, token: authToken, refreshToken: refreshToken });
    }));

    server.post('/api/account/token', wrapAsync(async (req, res, _next) => {
        const body = validation.read(validation.refreshBody, req.body);
        if(!body.token) {
            res.send({ success: false, message: 'Refresh token must be specified' });

            return;
        }

        const token = body.token;

        const user = await userService.getUserByUsername(token.username);
        if(!user) {
            res.send({ success: false, message: 'Invalid refresh token' });

            return;
        }

        if(user.username !== token.username) {
            logger.error(`Username ${user.username} did not match token username ${token.username}`);
            res.send({ success: false, message: 'Invalid refresh token' });

            return;
        }

        const refreshToken = (user.tokens || []).find(t => {
            return t._id.toString() === token.id;
        });
        if(!refreshToken) {
            res.send({ success: false, message: 'Invalid refresh token' });

            return;
        }

        if(!userService.verifyRefreshToken(user.username, refreshToken)) {
            res.send({ success: false, message: 'Invalid refresh token' });

            return;
        }

        if(user.disabled) {
            res.send({ success: false, message: 'Invalid refresh token' });

            return;
        }

        const userObj = user.getWireSafeDetails();

        const ip = clientIp(req);

        const authToken = jwt.sign(userObj, requiredConfig(configService, 'secret'), { expiresIn: '5m' });

        await userService.updateRefreshTokenUsage(refreshToken._id, ip);

        res.send({ success: true, user: userObj, token: authToken });
    }));

    server.post('/api/account/password-reset-finish', wrapAsync(async (req, res, _next) => {
        const body = validation.read(validation.activation, req.body);

        if(!body.id || !body.token || !body.newPassword) {
            return res.send({ success: false, message: 'Invalid parameters' });
        }

        const user = await userService.getUserById(body.id);
        if(!user) {
            res.send({ success: false, message: 'An error occured resetting your password, check the url you have entered and try again.' });

            return;
        }

        if(!user.resetToken) {
            logger.error('Got unexpected reset request for user', user.username);

            res.send({ success: false, message: 'An error occured resetting your password, check the url you have entered and try again.' });

            return;
        }

        if(isExpiredAccountToken(user.tokenExpires)) {
            res.send({ success: false, message: 'The reset token you have provided has expired.' });

            logger.error('Token expired', user.username);

            return;
        }

        const hmac = crypto.createHmac('sha512', requiredConfig(configService, 'hmacSecret'));
        const resetToken = hmac.update('RESET ' + user.username + ' ' + user.tokenExpires).digest('hex');

        if(resetToken !== body.token) {
            logger.error('Invalid reset token', user.username, body.token);

            res.send({ success: false, message: 'An error occured resetting your password, check the url you have entered and try again.' });

            return;
        }

        const resetUser = user;

        const passwordHash = await hashPassword(body.newPassword, 10);
        await userService.setPassword(resetUser, passwordHash);
        await userService.clearResetToken(resetUser);

        res.send({ success: true });
    }));

    server.post('/api/account/password-reset', wrapAsync(async (req, res) => {
        const body = validation.read(validation.resetBody, req.body);

        const response = await util.httpRequest(`https://www.google.com/recaptcha/api/siteverify?secret=${configService.getValue('captchaKey')}&response=${body.captcha}`);
        const answer: unknown = JSON.parse(response);
        if(!validation.isRecord(answer)) {
            throw new TypeError('Invalid provider response');
        }

        if(answer.success !== true) {
            return res.send({ success: false, message: 'Please complete the captcha correctly' });
        }

        res.send({ success: true });

        const user = await userService.getUserByUsername(body.username);
        if(!user) {
            logger.error('Username not found for password reset', body.username);

            return;
        }

        const expiration = moment().add(4, 'hours');
        const formattedExpiration = expiration.format('YYYYMMDD-HH:mm:ss');
        const hmac = crypto.createHmac('sha512', requiredConfig(configService, 'hmacSecret'));

        const resetToken = hmac.update(`RESET ${user.username} ${formattedExpiration}`).digest('hex');

        await userService.setResetToken(user, resetToken, formattedExpiration);
        const url = `https://doomtown.online/reset-password?id=${user._id}&token=${resetToken}`;
        const emailText = 'Hi,\n\nSomeone, hopefully you, has requested their password on The Doomtown Online (https://doomtown.online) to be reset.  If this was you, click this link ' + url + ' to complete the process.\n\n' +
            'If you did not request this reset, do not worry, your account has not been affected and your password has not been changed, just ignore this email.\n' +
            'Kind regards,\n\n' +
            'The Doomtown Online team';

        await sendEmail(user.email, 'The Doomtown Online - Password reset', emailText);
    }));

    server.put('/api/account/:username', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        const body = validation.read(validation.profileBody, req.body);
        const userToSet = body.data;

        if(req.user.username !== req.params.username) {
            return res.status(403).send({ message: 'Unauthorized' });
        }

        const user = await userService.getUserByUsername(req.params.username);
        if(!user) {
            return res.status(404).send({ message: 'Not found' });
        }

        const details: UserData = user.getDetails();

        details.email = userToSet.email;
        details.settings = userToSet.settings;

        if(userToSet.password && userToSet.password !== '') {
            details.password = await hashPassword(userToSet.password, 10);
        }

        details.enableGravatar = userToSet.enableGravatar;

        await downloadAvatar(details);

        await userService.update(details);

        const updatedUser = await userService.getUserByUsername(user.username);
        if(!updatedUser) {
            throw new HttpError(404, 'Not found');
        }
        const safeUser = updatedUser.getWireSafeDetails();
        let authToken;

        if(!updatedUser.disabled && safeUser.verified) {
            authToken = jwt.sign(safeUser, requiredConfig(configService, 'secret'), { expiresIn: '5m' });
        }

        res.send(Object.assign({ success: true }, { user: updatedUser.getWireSafeDetails(), token: authToken }));
    }));

    server.get('/api/account/:username/sessions', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        const user = await checkAuth(req, res);

        if(!user) {
            return;
        }

        const tokens = user.tokens || [];

        res.send({
            success: true,
            tokens: tokens.sort((a, b) => {
                // Preserve the previous comparator's 0/1 result and JS coercion.
                return Number((a.lastUsed as string) < (b.lastUsed as string));
            }).map(t => {
                return {
                    id: t._id,
                    ip: t.ip,
                    lastUsed: t.lastUsed
                };
            })
        });
    }));

    server.delete('/api/account/:username/sessions/:id', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        if(!req.params.username) {
            return res.send({ success: false, message: 'Username is required' });
        }

        if(!req.params.id) {
            return res.send({ success: false, message: 'Session Id is required' });
        }

        const user = await checkAuth(req, res);

        if(!user) {
            return;
        }

        const session = await userService.getRefreshTokenById(req.params.username, req.params.id);
        if(!session) {
            return res.status(404).send({ message: 'Not found' });
        }

        await userService.removeRefreshToken(req.params.username, req.params.id);

        res.send({ success: true, message: 'Session deleted successfully', tokenId: req.params.id });
    }));

    server.get('/api/account/:username/blocklist', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        const user = await checkAuth(req, res);

        if(!user) {
            return;
        }

        const blockList = user.blockList || [];
        res.send({ success: true, blockList: blockList.sort() });
    }));

    server.post('/api/account/:username/blocklist', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        const body = validation.read(validation.usernameBody, req.body);
        const user = await checkAuth(req, res);

        if(!user) {
            return;
        }

        const lowerCaseUser = body.username.toLowerCase();
        const blockList = user.blockList;

        if(blockList.find(user => {
            return user === lowerCaseUser;
        })) {
            return res.send({ success: false, message: 'Entry already on block list' });
        }

        blockList.push(lowerCaseUser);
        user.blockList = blockList;

        await userService.updateBlockList(user);
        const updatedUser = await userService.getUserByUsername(user.username);
        if(!updatedUser) {
            throw new HttpError(404, 'Not found');
        }

        res.send({ success: true, message: 'Block list entry added successfully', username: lowerCaseUser, user: updatedUser.getWireSafeDetails() });
    }));

    server.delete('/api/account/:username/blocklist/:entry', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        const user = await checkAuth(req, res);

        if(!user) {
            return;
        }

        if(!req.params.entry) {
            return res.send({ success: false, message: 'Parameter "entry" is required' });
        }

        if(!user.blockList) {
            user.blockList = [];
        }

        const lowerCaseUser = req.params.entry.toLowerCase();

        if(!user.blockList.find(user => {
            return user === lowerCaseUser;
        })) {
            return res.status(404).send({ message: 'Not found' });
        }

        user.blockList = user.blockList.filter(user => {
            return user !== lowerCaseUser;
        });

        await userService.updateBlockList(user);
        const updatedUser = await userService.getUserByUsername(user.username);
        if(!updatedUser) {
            throw new HttpError(404, 'Not found');
        }

        res.send({ success: true, message: 'Block list entry removed successfully', username: lowerCaseUser, user: updatedUser.getWireSafeDetails() });
    }));

    server.post('/api/account/:username/updateavatar', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        const user = await checkAuth(req, res);

        if(!user) {
            return;
        }

        await downloadAvatar(user.getDetails());

        res.send({ success: true });
    }));
};

async function downloadAvatar(user: Pick<UserData, 'username' | 'email' | 'enableGravatar'> & { avatarLink?: string }) {
    const avatar = await util.httpRequest((user.avatarLink || new User(user).getAvatarLink()) + '&s=24', { encoding: null });
    await writeFile(`public/img/avatar/${user.username}.png`, avatar, 'binary');
}

async function checkAuth(req: AuthenticatedRequest, res: HttpResponse) {
    const user = await userService.getUserByUsername(req.params.username);

    if(!req.user) {
        res.status(401).send({ message: 'Unauthorized' });

        return null;
    }

    if(req.user.username !== req.params.username) {
        res.status(403).send({ message: 'Forbidden' });

        return null;
    }

    if(!user) {
        res.status(401).send({ message: 'Unauthorized' });

        return null;
    }

    return user;
}

export function isExpiredAccountToken(expiration: string | null | undefined): boolean {
    if(!expiration) {
        return true;
    }
    const date = moment(expiration, 'YYYYMMDD-HH:mm:ss', true);
    return !date.isValid() || date.valueOf() < Date.now();
}
