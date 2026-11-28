import { readFile, readdir } from 'node:fs/promises';
import path = require('node:path');
import { MongoClient } from 'mongodb';
import config = require('../config.js');
import paths = require('../paths.js');
import type { DeckData, DeckCardEntry } from '../types/deck.js';

export async function parseDeck(filename: string): Promise<DeckData> {
    let name = '';
    let outfit: DeckData['outfit'] | undefined;
    const cards: DeckCardEntry[] = [];
    for(const line of (await readFile(filename, 'utf8')).split(/\r?\n/)) {
        const heading = line.match(/^# (.*)$/);
        const outfitLine = line.match(/^\[(.*)\]\(https?:\/\/dtdb\.co\/en\/card\/([0-9]+)\).*$/);
        const cardLine = line.match(/^\* ([1-9])x \[.*\]\(https?:\/\/dtdb\.co\/en\/card\/([0-9]+)\)(\*?).*$/);
        if(heading) {
            name = heading[1];
        } else if(outfitLine) {
            outfit = { type_code: 'outfit', type: 'Outfit', quantity: 1, title: outfitLine[1], code: outfitLine[2] };
        } else if(cardLine) {
            cards.push({ card: { code: cardLine[2] }, count: Number(cardLine[1]), starting: cardLine[3] === '*' ? 1 : 0 });
        }
    }
    if(!name || !outfit) {
        throw new Error(`Deck ${filename} has no name or outfit`);
    }
    console.log(`File ${filename} processed`);
    return { name, outfit, legend: null, drawCards: cards, lastUpdated: '2021-03-01T08:00:00.000+00:00', standaloneDeckId: '' };
}
export async function loadDeckFiles(directory: string) {
    const deckDir = path.join(directory, 'decks');
    const decks: DeckData[] = [];
    for(const file of await readdir(deckDir)) {
        if(file.endsWith('.md')) {
            decks.push(await parseDeck(path.join(deckDir, file)));
        }
    }
    return decks;
}
export async function importDecks(decks: DeckData[], collection: { insertOne(deck: DeckData): Promise<unknown> }) {
    for(const deck of decks) {
        await collection.insertOne(deck);
    }
}
export async function main() {
    const decks = await loadDeckFiles(paths.resolve('dtdb-data'));
    const client = await MongoClient.connect(config.dbPath || 'mongodb://127.0.0.1:27017/townsquare', { useNewUrlParser: true, useUnifiedTopology: true });
    try {
        await importDecks(decks, client.db().collection<DeckData>('decks'));
        console.log(decks.length + ' document(s) inserted into townsquare.decks');
    } finally {
        await client.close();
    }
}
if(require.main === module) {
    main().catch((error: unknown) => {
        console.error('Could not import decks', error); process.exitCode = 1;
    });
}
