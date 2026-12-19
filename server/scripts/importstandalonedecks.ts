import { readFileSync } from 'node:fs';
import type { IMonkManager } from 'monk';
import monk from 'monk';
import config = require('../config.js');
import paths = require('../paths.js');
import DeckService = require('../services/DeckService.js');
import { decks } from './data.js';
import type { DeckData } from '../types/deck.js';

class ImportStandaloneDecks {
    constructor(private db: Pick<IMonkManager, 'close'>,
        private deckService: { getByStandaloneId(id: string): Promise<DeckData | null>; createStandalone(deck: DeckData): Promise<unknown> },
        private filename = paths.resolve('dtdb-data', 'standalone-decks.json')) {}

    async import() {
        try {
            for(const deck of this.loadDecks()) {
                const existingDeck = await this.deckService.getByStandaloneId(deck.standaloneDeckId!);
                if(!existingDeck) {
                    console.log('Importing Standalone deck', deck.name);
                    await this.deckService.createStandalone(deck);
                }
            }
            console.log('Done importing standalone decks');
        } finally {
            await this.db.close();
        }
    }
    loadDecks() {
        return decks(JSON.parse(readFileSync(this.filename, 'utf8')) as unknown);
    }
}
if(require.main === module) {
    const db = monk(config.dbPath || 'mongodb://127.0.0.1:27017/townsquare');
    new ImportStandaloneDecks(db, new DeckService(db)).import().catch((error: unknown) => {
        console.error('Could not finish import', error);
        process.exitCode = 1;
    });
}
export = ImportStandaloneDecks;
