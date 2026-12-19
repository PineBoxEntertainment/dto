import type { Application } from 'express';
import type { ApiOptions } from '../types/http.js';
import passport = require('passport');

import { wrapAsync } from '../util.js';
import { wrapAuthenticated } from './http.js';
import * as validation from './validation.js';
import ServiceFactory = require('../services/ServiceFactory.js');

export function init(server: Application, options: ApiOptions) {
    const eventService = ServiceFactory.eventService(options.db);

    server.get('/api/events', wrapAsync(async function(req, res) {
        const events = await eventService.getEvents();

        return res.send({ success: true, events });
    }));

    server.post('/api/events', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canManageEvents) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        const { name, restricted, banned } = validation.read(validation.eventBody, req.body).event;
        const event = { name, restricted, banned };

        return eventService.create(event)
            .then(e => {
                res.send({ success: true, event: e });
            })
            .catch(() => {
                return res.send({ success: false, message: 'An error occured adding the event' });
            });
    }));

    server.put('/api/events/:id', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canManageEvents) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        const { name, restricted, banned } = validation.read(validation.eventBody, req.body).event;
        const event = {
            id: req.params.id,
            name,
            restricted,
            banned
        };

        return eventService.update(event)
            .then(e => {
                res.send({ success: true, event: e });
            })
            .catch(() => {
                return res.send({ success: false, message: 'An error occured adding the event' });
            });
    }));

    server.delete('/api/events/:id', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canManageEvents) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        const eventId = req.params.id;

        return eventService.delete(eventId)
            .then(() => {
                res.send({ success: true, eventId });
            })
            .catch(() => {
                return res.send({ success: false, message: 'An error occured deleting the event' });
            });
    }));
};
