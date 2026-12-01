import jimp = require('jimp');
import type { CardData } from '../../types/cards.js';

class PTDbImageSource {
    constructor(private username: string, private password: string) {}

    async fetchImage(card: CardData, imagePath: string): Promise<void> {
        if(!card.imagesrc) {
            return;
        }
        const origin = new URL(process.env.DTO_PTDB_ORIGIN || 'http://192.241.162.104');
        const url = new URL(card.imagesrc, origin);
        if(url.origin !== origin.origin) {
            throw new Error('Unexpected PTDB image origin');
        }
        const authorization = 'Basic ' + Buffer.from(this.username + ':' + this.password).toString('base64');
        const response = await fetch(url, { headers: { authorization }, redirect: 'error' });
        if(!response.ok) {
            throw new Error(`Unable to fetch image for ${card.code}: HTTP ${response.status}`);
        }
        const image = await jimp.read(Buffer.from(await response.arrayBuffer()));
        await image.writeAsync(imagePath);
    }
}
export = PTDbImageSource;
