import { Buffer } from 'node:buffer';
import jimp = require('jimp');
import type { CardData } from '../../types/cards.js';

class DtDbImageSource {
    async fetchImage(card: CardData, imagePath: string): Promise<void> {
        if(!card.imagesrc) {
            console.log(`Could not fetch image for ${card.title} as there is no image source "imagesrc"`);
            return;
        }
        const url = new URL(card.imagesrc.replace(/^\//, ''), 'https://dtdb.co/');
        const response = await fetch(url);
        if(!response.ok) {
            throw new Error(`Unable to fetch image for ${card.code} from ${url}: HTTP ${response.status}`);
        }
        console.log('Downloading image for ' + card.code);
        const image = await jimp.read(Buffer.from(await response.arrayBuffer()));
        await image.writeAsync(imagePath);
    }
}
export = DtDbImageSource;
