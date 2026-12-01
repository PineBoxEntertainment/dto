import fs = require('node:fs');
import path = require('node:path');
import { packFile, packs } from '../data.js';
import type { CardData, PackData } from '../../types/cards.js';

class JsonCardSource {
    cards: CardData[];
    packs: PackData[];

    constructor(directory: string) {
        const data = this.loadPackFiles(directory);
        this.packs = data.packs;
        this.cards = data.cards;
    }

    loadPackFiles(directory: string) {
        const cards: CardData[] = [];
        for(const file of fs.readdirSync(path.join(directory, 'packs')).filter(file => file.endsWith('.json'))) {
            const pack = packFile(JSON.parse(fs.readFileSync(path.join(directory, 'packs', file), 'utf8')) as unknown);
            if(pack.code !== 'alt') {
                cards.push(...pack.cards);
            }
        }
        return { cards, packs: packs(JSON.parse(fs.readFileSync(path.join(directory, 'dtr-packs.json'), 'utf8')) as unknown) };
    }

    getCards() {
        return this.cards;
    }
    getPtCards() {
        return this.cards.filter(card => this.packs.some(pack => pack.code === card.pack_code && pack.isPt));
    }
    getPacks() {
        return this.packs;
    }
    getPtPacks() {
        return this.packs.filter(pack => pack.isPt);
    }
}

export = JsonCardSource;
