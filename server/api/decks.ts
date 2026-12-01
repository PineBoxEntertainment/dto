import type { Application } from 'express';
import type { ApiOptions } from '../types/http.js';
import passport = require('passport');

import DeckService = require('../services/DeckService.js');
import { wrapAsync } from '../util.js';
import { wrapAuthenticated } from './http.js';
import * as validation from './validation.js';

export function init(server: Application, options: ApiOptions) {
    const deckService = new DeckService(options.db);

    server.get('/api/decks/:id', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        if(!req.params.id || req.params.id === '') {
            return res.status(404).send({ message: 'No such deck' });
        }

        const deck = await deckService.getById(req.params.id);

        if(!deck) {
            return res.status(404).send({ message: 'No such deck' });
        }

        if(deck.username !== req.user.username) {
            return res.status(401).send({ message: 'Unauthorized' });
        }

        res.send({ success: true, deck: deck });
    }));

    server.get('/api/decks', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        const decks = await deckService.findByUserName(req.user.username);
        res.send({ success: true, decks: decks });
    }));

    server.put('/api/decks/:id', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        const deck = await deckService.getById(req.params.id);

        if(!deck) {
            return res.status(404).send({ message: 'No such deck' });
        }

        if(deck.username !== req.user.username) {
            return res.status(401).send({ message: 'Unauthorized' });
        }

        const body = validation.read(validation.deckBody, req.body);
        const data = { ...body.deck, id: req.params.id, username: req.user.username };

        await deckService.update(data);

        res.send({ success: true, message: 'Saved' });
    }));

    server.post('/api/decks', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        const body = validation.read(validation.deckBody, req.body);
        const deck = { ...body.deck, username: req.user.username };
        await deckService.create(deck);
        res.send({ success: true });
    }));

    server.delete('/api/decks/:id', passport.authenticate('jwt', { session: false }), wrapAuthenticated(async function(req, res) {
        const id = req.params.id;

        const deck = await deckService.getById(id);

        if(!deck) {
            return res.status(404).send({ success: false, message: 'No such deck' });
        }

        if(deck.username !== req.user.username) {
            return res.status(401).send({ message: 'Unauthorized' });
        }

        await deckService.delete(id);
        res.send({ success: true, message: 'Deck deleted successfully', deckId: id });
    }));

    server.get('/api/standalone-decks', wrapAsync(async (_req, res) => {
        res.send({ success: true, decks: await deckService.getStandaloneDecks() });
    }));
};
