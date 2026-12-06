import type { IMonkManager } from 'monk';
import { ObjectId } from 'mongodb';
import { getCollection } from './collection.js';
import type { DatabaseId, RefreshToken, UserData, StoredUserData, StoredUserPermissions, LegacyPermissions } from '../types/user.js';
import ConfigService = require('./ConfigService.js');
import moment = require('moment');
import crypto = require('node:crypto');
import { EventEmitter } from 'node:events';

import { escapeRegex } from '../util.js';
import logger = require('../log.js');
import User = require('../models/User.js');

class UserService extends EventEmitter<{ onBlocklistChanged: [Pick<UserData, 'username' | 'blockList'>] }> {
    private users;
    private sessions;
    private configService;

    constructor(db: IMonkManager, configService: ConfigService) {
        super();

        this.users = getCollection<StoredUserData>(db, 'users');
        this.sessions = getCollection<{ _id?: DatabaseId }>(db, 'sessions');
        this.configService = configService;
    }

    getUserByUsername(username: string): Promise<User | undefined> {
        return this.users.find({ username: { '$regex': new RegExp('^' + escapeRegex(username.toLowerCase()) + '$', 'i') } })
            .then(users => {
                return users[0] && new User(this.fromStoredUser(users[0]));
            })
            .catch((err: unknown) => {
                logger.error('Error fetching users', err);

                throw new Error('Error occured fetching users');
            });
    }

    getUserByEmail(email: string): Promise<User | undefined> {
        return this.users.find({ email: { '$regex': new RegExp('^' + escapeRegex(email.toLowerCase()) + '$', 'i') } })
            .then(users => {
                return users[0] && new User(this.fromStoredUser(users[0]));
            })
            .catch((err: unknown) => {
                logger.error('Error fetching users', err);

                throw new Error('Error occured fetching users');
            });
    }

    getUserById(id: DatabaseId): Promise<User | undefined> {
        return this.users.find({ _id: id })
            .then(users => {
                return users[0] && new User(this.fromStoredUser(users[0]));
            })
            .catch((err: unknown) => {
                logger.error('Error fetching users', err);

                throw new Error('Error occured fetching users');
            });
    }

    addUser(user: UserData) {
        return this.users.insert(user)
            .then(() => {
                return user;
            })
            .catch((err: unknown) => {
                logger.error('Error adding user', err, user);

                throw new Error('Error occured adding user');
            });
    }

    private fromStoredUser(record: StoredUserData): UserData {
        const enableGravatar = record.enableGravatar === '' || record.enableGravatar === 'false' ? false :
            record.enableGravatar === 'true' ? true : record.enableGravatar;
        const permissions = record.permissions;
        const isLegacyArray = (value: StoredUserPermissions | LegacyPermissions): value is LegacyPermissions => Array.isArray(value);
        if(permissions === undefined || permissions === null || isLegacyArray(permissions)) {
            return { ...record, enableGravatar, permissions };
        }
        // Normalize in memory only; do not rewrite an existing database record.
        // In particular, the string "false" must not become a truthy grant.
        const normalized = Object.fromEntries(Object.entries(permissions).map(([key, value]): [string, boolean | undefined] =>
            [key, value === 'true' ? true : value === 'false' ? false : value]));
        return { ...record, enableGravatar, permissions: normalized };
    }

    update(user: UserData) {
        const toSet: Partial<UserData> = {
            email: user.email,
            enableGravatar: user.enableGravatar,
            settings: user.settings,
            permissions: user.permissions,
            verified: user.verified,
            disabled: user.disabled
        };

        if(user.password && user.password !== '') {
            toSet.password = user.password;
        }

        return this.users.update({ username: user.username }, { '$set': toSet }).catch((err: unknown) => {
            logger.error(err);

            throw new Error('Error setting user details');
        });
    }

    updateBlockList(user: Pick<UserData, 'username' | 'blockList'>) {
        return this.users.update({ username: user.username }, {
            '$set': {
                blockList: user.blockList
            }
        }).then(() => {
            this.emit('onBlocklistChanged', user);
        }).catch((err: unknown) => {
            logger.error(err);

            throw new Error('Error setting user details');
        });
    }

    setResetToken(user: Pick<UserData, 'username'>, token: string, tokenExpiration: string) {
        return this.users.update({ username: user.username }, { '$set': { resetToken: token, tokenExpires: tokenExpiration } })
            .catch((err: unknown) => {
                logger.error(err);

                throw new Error('Error setting reset token');
            });
    }

    setPassword(user: Pick<UserData, 'username'>, password: string) {
        return this.users.update({ username: user.username }, { '$set': { password: password } })
            .catch((err: unknown) => {
                logger.error(err);

                throw new Error('Error setting password');
            });
    }

    clearResetToken(user: Pick<UserData, 'username'>) {
        return this.users.update({ username: user.username }, { '$set': { resetToken: undefined, tokenExpires: undefined } })
            .catch((err: unknown) => {
                logger.error(err);

                throw new Error('Error clearing reset token');
            });
    }

    activateUser(user: Pick<UserData, 'username'>) {
        return this.users.update({ username: user.username }, { '$set': { activationToken: undefined, activationExpiry: undefined, verified: true } })
            .catch((err: unknown) => {
                logger.error(err);

                throw new Error('Error activating user');
            });
    }

    async clearUserSessions(username: string): Promise<boolean> {
        const user = await this.getUserByUsername(username);
        if(!user) {
            throw 'User not found';
        }

        await this.users.update({ username: username }, { '$set': { tokens: [] } });
        return true;
    }

    private createRefreshHmac() {
        const secret = this.configService.getValue('hmacSecret');
        if(secret === undefined) {
            throw new TypeError('hmacSecret is required for refresh tokens');
        }

        return crypto.createHmac('sha512', secret);
    }

    addRefreshToken(username: string, token: string | undefined, ip: string | undefined) {
        const expiration = moment().add(1, 'months');
        const hmac = this.createRefreshHmac();

        const newId = new ObjectId();
        const encodedToken = hmac.update(`REFRESH ${username} ${newId}`).digest('hex');

        return this.users.update({ username: username }, {
            '$push': {
                tokens: {
                    '_id': newId,
                    token: encodedToken,
                    exp: expiration.toDate(),
                    ip: ip,
                    lastUsed: new Date()
                }
            }
        }).then(() => {
            return {
                id: newId,
                username: username,
                token: encodedToken
            };
        }).catch((err: unknown) => {
            logger.error(err);

            return undefined;
        });
    }

    verifyRefreshToken(username: string, refreshToken: RefreshToken): boolean {
        const hmac = this.createRefreshHmac();
        const encodedToken = hmac.update(`REFRESH ${username} ${refreshToken._id}`).digest('hex');

        if(encodedToken !== refreshToken.token) {
            return false;
        }

        const now = moment();
        // Preserve the old numeric comparison, including legacy string coercion.
        if(Number(refreshToken.exp instanceof Date ? refreshToken.exp.valueOf() : refreshToken.exp) < now.valueOf()) {
            return false;
        }

        return true;
    }

    updateRefreshTokenUsage(tokenId: DatabaseId, ip: string | undefined) {
        return this.users.update({ tokens: { '$elemMatch': { _id: tokenId } } }, {
            $set: { 'tokens.$.ip': ip, 'tokens.$.lastUsed': new Date() }
        }).catch((err: unknown) => {
            logger.error(err);
            return undefined;
        });
    }

    getRefreshTokenById(username: string, tokenId: DatabaseId): Promise<UserData | undefined> {
        return this.users.find({ username: username, tokens: { '$elemMatch': { _id: tokenId } } })
            .then(users => {
                return users[0] && this.fromStoredUser(users[0]);
            })
            .catch((err: unknown) => {
                logger.error(err);
                return undefined;
            });
    }

    removeRefreshToken(username: string, tokenId: DatabaseId) {
        return this.users.update({ username: username }, { '$pull': { tokens: { _id: tokenId } } }).catch((err: unknown) => {
            logger.error(err);
            return undefined;
        });
    }

    setSupporterStatus(username: string, isSupporter: boolean) {
        return this.users.update({ username: username }, { '$set': { 'permissions.isSupporter': isSupporter } });
    }

    async getPossiblyLinkedAccounts(user: Pick<UserData, 'username' | 'tokens'>): Promise<UserData[] | undefined> {
        if(!user.tokens) {
            return [];
        }

        const ips = [...new Set(user.tokens.map(token => token.ip).filter(ip => ip))];

        return this.users.find({ 'tokens.ip': { '$in': ips } }).then(users => users.map(record => this.fromStoredUser(record))).catch((err: unknown) => {
            logger.error('Error finding related ips', err, user.username);
            return undefined;
        });
    }
}

export = UserService;
