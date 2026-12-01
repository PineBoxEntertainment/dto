import { readFile } from 'node:fs/promises';
import type { IMonkManager } from 'monk';
import { getCollection } from './collection.js';
import { parseOfficialVersions } from './restrictedList.js';
import type { CardData, EventData, PackData } from '../types/cards.js';
import type { OfficialRestrictedVersion } from '../types/services.js';
import paths = require('../paths.js');
import moment = require('moment');

import logger = require('../log.js');

class CardService {
    private cards;
    private packs;
    private events;

    constructor(db: IMonkManager) {
        this.cards = getCollection<CardData>(db, 'cards');
        this.packs = getCollection<PackData>(db, 'packs');
        this.events = getCollection<EventData>(db, 'events');
    }

    addCards(cards: CardData[]) {
        return this.cards.insert(cards);
    }

    addPacks(packs: PackData[]) {
        return this.packs.insert(packs);
    }

    replaceCards(cards: CardData[]) {
        return this.cards.remove({})
            .then(() => this.cards.insert(cards));
    }

    replacePacks(cards: PackData[]) {
        return this.packs.remove({})
            .then(() => this.packs.insert(cards));
    }

    getAllCards(): Promise<Record<string, CardData> | undefined> {
        return this.cards.find({})
            .then(result => {
                const cards: Record<string, CardData> = {};

                for(const card of result) {
                    cards[card.code] = card;
                }

                return cards;
            }).catch((err: unknown) => {
                logger.info(err);
                return undefined;
            });
    }

    getAllPacks(): Promise<PackData[] | undefined> {
        return this.packs.find({}).catch((err: unknown) => {
            logger.info(err);
            return undefined;
        });
    }

    async getRestrictedList(): Promise<EventData[]> {
        const data = await readFile(paths.resolve('dtdb-data', 'restricted-list.json'), 'utf8');
        const versions = parseOfficialVersions(JSON.parse(data) as unknown);
        const officialLists = this.convertOfficialListToNewFormat(versions).sort((a, b) => {
            // default to new versions of cards.
            if(a.cardSet === 'original' && b.cardSet !== 'original') {
                return 1;
            }

            return a.date > b.date ? -1 : 1;
        });

        try {
            const events = await this.events.find({});
            return [...officialLists, ...events];
        } catch(err) {
            logger.info('Unable to load events: ' + err);
            return officialLists;
        }
    }

    convertOfficialListToNewFormat(versions: OfficialRestrictedVersion[]) {
        const cardSets = [...new Set(versions.map(version => version.cardSet))];

        return cardSets.map(cardSet => {
            const activeVersion = this.getActiveVersion(versions, cardSet);
            const defaultFormat = activeVersion.formats.find(format => format.name === 'default');
            if(!defaultFormat) {
                throw new Error('Restricted-list version has no default format');
            }
            return {
                _id: `${activeVersion.issuer}-${activeVersion.version}`.replace(' ', '-').toLowerCase(),
                name: `${activeVersion.issuer} v${activeVersion.version}`,
                date: activeVersion.date,
                issuer: activeVersion.issuer,
                cardSet: activeVersion.cardSet,
                version: activeVersion.version,
                restricted: defaultFormat.restricted,
                restrictedFrom: defaultFormat.restrictedFrom,
                restrictedUpTo: defaultFormat.restrictedUpTo,
                banned: activeVersion.bannedCards,
                isPt: activeVersion.code.startsWith('pt.'),
                official: true
            };
        });
    }

    getActiveVersion(versions: OfficialRestrictedVersion[], cardSet: string) {
        const now = moment();
        const versionsForCardset = versions.filter(version => version.cardSet === cardSet);
        return versionsForCardset.reduce((max, list) => {
            const effectiveDate = moment(list.date, 'YYYY-MM-DD');
            if(effectiveDate.valueOf() <= now.valueOf() && effectiveDate.valueOf() > moment(max.date, 'YYYY-MM-DD').valueOf()) {
                return list;
            }

            return max;
        });
    }
}

export = CardService;
