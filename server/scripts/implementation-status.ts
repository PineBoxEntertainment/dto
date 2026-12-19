import { readFileSync } from 'node:fs';
import path = require('node:path');
import paths = require('../paths.js');
import implementedCards = require('../game/cards/index.js');
import { packFile } from './data.js';

export function implementationStatus(packCode: string, directory = paths.resolve('dtdb-data')) {
    if(!/^[a-zA-Z0-9._-]+$/.test(packCode)) {
        throw new Error('Invalid pack code');
    }
    const pack = packFile(JSON.parse(readFileSync(path.join(directory, 'packs', packCode + '.json'), 'utf8')) as unknown);
    return pack.cards.map(card => `* [${implementedCards[card.code] ? 'x' : ' '}] ${card.code} - [${card.title}](https://dtdb.co/en/card/${card.code})`);
}
if(require.main === module) {
    if(!process.argv[2]) {
        console.log('Usage: implementation-status.js PACK_CODE [PATH_TO_JSON_DATA]');
        process.exitCode = 1;
    } else {
        try {
            implementationStatus(process.argv[2], process.argv[3]).forEach(line => console.log(line));
        } catch(error) {
            console.error(error); process.exitCode = 1;
        }
    }
}
