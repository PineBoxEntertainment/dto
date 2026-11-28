import passport = require('passport');
import type { Application } from 'express';
import type { ApiOptions } from '../types/http.js';
import type { UserData } from '../types/user.js';
import ServiceFactory = require('../services/ServiceFactory.js');
import logger = require('../log.js');
import { wrapAuthenticated } from './http.js';
import { read, adminUserBody } from './validation.js';

export function init(server: Application, options: ApiOptions) {
    const userService = ServiceFactory.userService(options.db, ServiceFactory.configService());
    server.get('/api/user/:username', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        if(!req.user.permissions.canManageUsers) {
            return res.status(403).send({ message: 'Forbidden' });
        }
        try {
            const user = await userService.getUserByUsername(req.params.username);
            if(!user) {
                return res.status(404).send({ message: 'Not found' });
            }
            const linkedAccounts = await userService.getPossiblyLinkedAccounts(user);
            return res.send({ success: true, user: user.getFullDetails(), linkedAccounts: linkedAccounts
                && linkedAccounts.map(account => account.username).filter(name => name !== user.username) });
        } catch(error) {
            logger.error(error);
            return res.send({ success: false, message: 'An error occurred searching the user.  Please try again later.' });
        }
    }));

    server.put('/api/user/:username', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async (req, res) => {
        if(!req.user.permissions.canManageUsers) {
            return res.status(403).send({ message: 'Forbidden' });
        }
        const userToSet = read(adminUserBody, req.body).userToChange;
        try {
            const dbUser = await userService.getUserByUsername(req.params.username);
            if(!dbUser) {
                return res.status(404).send({ message: 'Not found' });
            }
            const user: UserData = dbUser.getDetails();
            if(req.user.permissions.canManagePermissions) {
                user.permissions = userToSet.permissions;
            }
            user.verified = userToSet.verified;
            user.disabled = userToSet.disabled;
            await userService.update(user);
            return res.send({ success: true });
        } catch{
            return res.send({ success: false, message: 'An error occured saving the user' });
        }
    }));
}
