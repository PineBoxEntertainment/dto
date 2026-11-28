import type { CardData } from '../../server/types/cards.js';
import { packFile } from '../../server/scripts/data.js';
/*eslint no-console:0 */

import fs = require('fs');
import path = require('path');
import paths = require('../../server/paths');

import {matchCardByNameAndPack} from './cardutil.js';

const PathToSubModulePacks = paths.resolve('dtdb-data', 'packs');

const DefaultDeck = [
    'Jackson\'s Strike', 'Jackson\'s Strike',
    'Hustings', 'Hustings',
    'Blake Ranch', 'Blake Ranch',
    'Bunkhouse', 'Bunkhouse',
    'Circle M Ranch', 'Circle M Ranch',
    'Mustang', 'Mustang',
    'Roan', 'Roan',
    'Shotgun', 'Shotgun',
    'Buffalo Rifle', 'Buffalo Rifle',
    'Bad Company', 'Bad Company',
    'Pistol Whip', 'Pistol Whip',
    'Ambush', 'Ambush'
];

type CardLabel = string | { name: string; count: number };
interface DeckProperties { outfitTitle: string; legendTitle?: string; cardTitles: CardLabel[]; startingTitles: string[]; cardCodes?: string[]; addDefaultDeck?: boolean }
class DeckBuilder {
    cardsByCode: Record<string, CardData>;
    cards: CardData[];
    constructor() {
        this.cardsByCode = this.loadCards(PathToSubModulePacks);
        this.cards = Object.values(this.cardsByCode);
    }

    loadCards(directory: string) {
        const cards: Record<string, CardData> = {};

        const jsonPacks = fs.readdirSync(directory).filter(file => file.endsWith('.json'));

        for(const file of jsonPacks) {
            const pack = packFile(JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8')) as unknown);

            for(const card of pack.cards) {
                card.pack_code = pack.code;
                if(card.pack_code !== 'alt') {
                    cards[card.code] = card;
                }
            }
        }

        return cards;
    }

    buildDeck(properties: DeckProperties) {
        const params = Object.assign({ addDefaultDeck: true }, properties);
        if(params.addDefaultDeck) {
            params.cardTitles = params.cardTitles.concat(DefaultDeck);
        }
        if(params.cardCodes) {
            params.cardTitles = params.cardTitles.concat(params.cardCodes);
        }
        const allCards = this.createCardCounts(params.cardTitles);
        const outfit = this.getCard(params.outfitTitle);
        const legend = params.legendTitle ? this.getCard(params.legendTitle) : null;
        let starting = 0;
        allCards.forEach(cardCount => {
            if(params.startingTitles.includes(cardCount.card.title)) {
                cardCount.starting = 1;
                starting++;
            }
        });

        return {
            outfit: outfit,
            legend: legend,
            drawCards: allCards.filter(cardCount => ['dude', 'deed', 'goods', 'spell', 'action'].includes(cardCount.card.type_code)),
            starting: starting
        };
    }

    createCardCounts(cardLabels: CardLabel[]) {
        const cardCounts: Record<string, { card: CardData; count: number; starting?: number }> = {};
        for(const label of cardLabels) {
            let cardTitle = typeof label === 'string' ? label : label.name;
            let count = 1;
            if(typeof label !== 'string') {
                cardTitle = label.name;
                count = label.count;
            }

            const cardData = this.getCard(cardTitle);
            if(cardCounts[cardData.code]) {
                cardCounts[cardData.code].count += count;
            } else {
                cardCounts[cardData.code] = {
                    count: count,
                    card: cardData
                };
            }
        }
        return Object.values(cardCounts);
    }

    getCard(codeOrLabelOrName: string) {
        if(this.cardsByCode[codeOrLabelOrName]) {
            return this.cardsByCode[codeOrLabelOrName];
        }

        const cardsByTitle = this.cards.filter(matchCardByNameAndPack(codeOrLabelOrName));

        if(cardsByTitle.length === 0) {
            throw new Error(`Unable to find any card matching ${codeOrLabelOrName}`);
        }

        return cardsByTitle[0];
    }
}

declare namespace DeckBuilder {
    export type Properties = DeckProperties;
}
export = DeckBuilder;
