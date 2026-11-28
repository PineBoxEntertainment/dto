import type { Application } from 'express';
import type { ApiOptions } from '../types/http.js';
import { wrapAuthenticated } from './http.js';
import passport = require('passport');

import ServiceFactory = require('../services/ServiceFactory.js');
import logger = require('../log.js');

export function init(server: Application, options: ApiOptions) {
    const messageService = ServiceFactory.messageService(options.db);

    server.delete('/api/messages/:messageId', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canModerateChat) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        return messageService.removeMessage(req.params.messageId).then(() => {
            res.send({ success: true });
        }).catch(err => {
            logger.error(err);
            res.send({ success: false, message: 'An error occured deleting the message' });
        });
    }));
};
