import type { IMonkManager } from 'monk';
import { getCollection } from './collection.js';
import type { DeckData, DeckWriteRequest } from '../types/deck.js';
import type { DatabaseId } from '../types/user.js';
import logger = require('../log.js');

class DeckService {
    private decks;

    constructor(db: IMonkManager) {
        this.decks = getCollection<DeckData>(db, 'decks');
    }

    getById(id: DatabaseId) {
        return this.decks.findOne({ _id: id })
            .catch((err: unknown) => {
                logger.error('Unable to fetch deck', err);
                throw new Error('Unable to fetch deck ' + id);
            });
    }

    getByStandaloneId(id: string) {
        return this.decks.findOne({ standaloneDeckId: id })
            .catch((err: unknown) => {
                logger.error('Unable to fetch standalone deck', err);
                throw new Error('Unable to fetch standalone deck ' + id);
            });
    }

    findByUserName(userName: string) {
        return this.decks.find({ username: userName }, { sort: { lastUpdated: -1 } });
    }

    getStandaloneDecks() {
        return this.decks.find({ standaloneDeckId: { $exists: true } }, { sort: { lastUpdated: -1 } });
    }

    create(deck: DeckWriteRequest) {
        const properties = {
            username: deck.username,
            name: deck.deckName,
            outfit: deck.outfit,
            legend: deck.legend,
            drawCards: deck.drawCards,
            lastUpdated: new Date()
        };

        return this.decks.insert(properties);
    }

    createStandalone(deck: DeckData) {
        const properties = {
            name: deck.name,
            outfit: deck.outfit,
            legend: deck.legend,
            drawCards: deck.drawCards,
            lastUpdated: deck.lastUpdated,
            standaloneDeckId: deck.standaloneDeckId
        };

        return this.decks.insert(properties);
    }

    update(deck: DeckWriteRequest & { id: DatabaseId }) {
        const properties = {
            username: deck.username,
            name: deck.deckName,
            outfit: deck.outfit,
            legend: deck.legend,
            drawCards: deck.drawCards,
            lastUpdated: new Date()
        };

        return this.decks.update({ _id: deck.id }, { '$set': properties });
    }

    delete(id: DatabaseId) {
        return this.decks.remove({ _id: id });
    }
}

export = DeckService;

