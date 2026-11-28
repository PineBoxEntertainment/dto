import type { IMonkManager } from 'monk';
import { getCollection } from './collection.js';
import type { SavedGameData } from '../types/services.js';
import logger = require('../log.js');

class GameService {
    private games;

    constructor(db: IMonkManager) {
        this.games = getCollection<SavedGameData>(db, 'games');
    }

    create(game: SavedGameData) {
        return this.games.insert(game)
            .catch((err: unknown) => {
                logger.error('Unable to create game', err);
                throw new Error('Unable to create game');
            });
    }

    update(game: SavedGameData) {
        const properties = {
            eventName: game.eventName,
            startedAt: game.startedAt,
            players: game.players,
            score: game.soloScore,
            winner: game.winner,
            winReason: game.winReason,
            finishedAt: game.finishedAt
        };
        return this.games.update({ gameId: game.gameId }, { '$set': properties })
            .catch((err: unknown) => {
                logger.error('Unable to update game', err);
                throw new Error('Unable to update game');
            });
    }

    getAllGames(from: string, to: string): Promise<SavedGameData[]> {
        return this.games.find()
            .then(games => {
                // Retain JavaScript's relational coercion for legacy Date records and
                // string bounds. Parsing dates here would change the stats selection.
                return games.filter(game => {
                    const startedAt = game.startedAt as string;
                    return startedAt >= from && startedAt < to;
                });
            })
            .catch((err: unknown) => {
                logger.error('Unable to get all games from', from, 'to', to, err);
                throw new Error('Unable to get all games');
            });
    }
}

export = GameService;

