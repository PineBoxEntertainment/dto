import type { Application } from 'express';
import type { ApiOptions } from '../types/http.js';
import CardService = require('../services/CardService.js');
import { wrapAsync } from '../util.js';

export function init(server: Application, options: ApiOptions) {
    const cards = new CardService(options.db);
    server.get('/api/cards', wrapAsync(async (_req, res) => {
        res.send({ success: true, cards: await cards.getAllCards() });
    }));
    server.get('/api/packs', wrapAsync(async (_req, res) => {
        res.send({ success: true, packs: await cards.getAllPacks() });
    }));
    server.get('/api/restricted-list', wrapAsync(async (_req, res) => {
        res.send({ success: true, restrictedList: await cards.getRestrictedList() });
    }));
}
