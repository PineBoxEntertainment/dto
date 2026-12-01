import type { Application } from 'express';
import type { ApiOptions } from '../types/http.js';
import passport = require('passport');

import NewsService = require('../services/NewsService.js');
import logger = require('../log.js');
import { wrapAsync } from '../util.js';
import { wrapAuthenticated } from './http.js';
import * as validation from './validation.js';

export function init(server: Application, options: ApiOptions) {
    const newsService = new NewsService(options.db);

    server.get('/api/news', wrapAsync(async (req, res) => {
        return newsService.getRecentNewsItems({ limit: validation.read(validation.optional(validation.string), req.query.limit, 'Invalid news limit') })
            .then(news => {
                res.send({ success: true, news: news });
            })
            .catch((err: unknown) => {
                logger.error(err);

                res.send({ success: false, message: 'Error loading news' });
            });
    }));

    server.post('/api/news', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canEditNews) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        const body = validation.read(validation.textBody, req.body);
        const newsItem = await newsService.addNews({ poster: req.user.username, text: body.text, datePublished: new Date() });
        res.send({ success: true, newsItem: newsItem });
    }));

    server.put('/api/news/:id', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canEditNews) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        const body = validation.read(validation.textBody, req.body);
        await newsService.editNews(req.params.id, body.text);
        res.send({ success: true, id: req.params.id, text: body.text });
    }));

    server.delete('/api/news/:id', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.user.permissions || !req.user.permissions.canEditNews) {
            return res.status(403).send({ message: 'Forbidden' });
        }

        await newsService.deleteNews(req.params.id);

        res.send({ success: true, message: 'News item deleted successfully', id: req.params.id });
    }));
};
