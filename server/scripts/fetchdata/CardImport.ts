import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path = require('node:path');
import { setTimeout } from 'node:timers/promises';
import type { IMonkManager } from 'monk';
import type { CardData, PackData } from '../../types/cards.js';

interface DataSource {
    getCards(): CardData[] | Promise<CardData[]>;
    getPtCards(): CardData[] | Promise<CardData[]>;
    getPacks(): PackData[] | Promise<PackData[]>;
    getPtPacks(): PackData[] | Promise<PackData[]>;
}
interface ImageSource { fetchImage(card: CardData, imagePath: string): Promise<void> }

interface ImportOptions {
    'only-images'?: boolean;
    'replace-cards'?: boolean;
    'replace-packs'?: boolean;
    'no-images'?: boolean;
    'only-pack'?: string;
    'except-pack'?: string;
}

class CardImport {
    private cardService;
    constructor(private db: Pick<IMonkManager, 'close'>, private dataSource: DataSource,
        private imageSource: ImageSource, private imageDir: string, private isPt: boolean,
        cardService: { replaceCards(cards: CardData[]): Promise<unknown>; replacePacks(packs: PackData[]): Promise<unknown>;
            addCards?(cards: CardData[]): Promise<unknown>; addPacks?(packs: PackData[]): Promise<unknown> },
        private options: ImportOptions = {}) {
        this.cardService = cardService;
    }

    async import() {
        try {
            // Wait for both operations to settle before closing their shared database.
            const results = await Promise.allSettled([this.importCards(), this.importPacks()]);
            for(const result of results) {
                if(result.status === 'rejected') {
                    throw result.reason;
                }
            }
        } finally {
            await this.db.close();
        }
    }

    async importCards() {
        const cards = await (this.isPt ? this.dataSource.getPtCards() : this.dataSource.getCards());
        if(!this.options['only-images']) {
            if(this.options['replace-cards'] === false) {
                if(!this.cardService.addCards) {
                    throw new Error('Card import does not support appending');
                }
                await this.cardService.addCards(cards);
            } else {
                await this.cardService.replaceCards(cards);
            }
        }
        console.info(cards.length + ' cards fetched');
        if(!this.options['no-images']) {
            await this.fetchImages(cards.filter(card => (!this.options['only-pack'] || card.pack_code === this.options['only-pack']) &&
                (!this.options['except-pack'] || card.pack_code !== this.options['except-pack'])));
        }
    }

    async fetchImages(cards: CardData[]) {
        await mkdir(this.imageDir, { recursive: true });
        let downloaded = false;
        for(const card of cards) {
            if(!/^[a-zA-Z0-9._-]+$/.test(card.code)) {
                throw new Error('Invalid image card code');
            }
            const imagePath = path.join(this.imageDir, card.code + '.jpg');
            if(!existsSync(imagePath)) {
                if(downloaded) {
                    await setTimeout(200);
                }
                await this.imageSource.fetchImage(card, imagePath);
                downloaded = true;
            }
        }
        console.log('Done downloading');
    }

    async importPacks() {
        const packs = await (this.isPt ? this.dataSource.getPtPacks() : this.dataSource.getPacks());
        if(this.options['only-images']) {
            return;
        }
        if(this.options['replace-packs'] === false) {
            if(!this.cardService.addPacks) {
                throw new Error('Pack import does not support appending');
            }
            await this.cardService.addPacks(packs);
        } else {
            await this.cardService.replacePacks(packs);
        }
        console.info(packs.length + ' packs fetched');
    }
}
export = CardImport;
