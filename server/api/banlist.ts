import type { Application } from 'express';
import type { ApiOptions } from '../types/http.js';
import passport = require('passport');

import { wrapAsync } from '../util.js';
import { wrapAuthenticated } from './http.js';
import * as validation from './validation.js';
import ServiceFactory = require('../services/ServiceFactory.js');

export function init(server: Application, options: ApiOptions) {
    let banlistService = ServiceFactory.banlistService(options.db);

    server.get('/api/banlist', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canManageBanlist) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        let banlist = await banlistService.getBanList();

        return res.send({ success: true, banlist: banlist });
    }));

    server.post('/api/banlist', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canManageBanlist) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        const body = validation.read(validation.ipBody, req.body);
        let entry = await banlistService.getEntryByIp(body.ip);
        if(entry) {
            return res.status(400).send({ success: false, message: 'Already exists' });
        }

        entry = {
            ip: body.ip,
            user: req.user.username,
            added: new Date()
        };

        return banlistService.addBanlistEntry(entry)
            .then(ip => {
                res.send({ success: true, entry: ip });
            })
            .catch(() => {
                return res.send({ success: false, message: 'An error occured adding the banlist entry' });
            });
    }));
};
