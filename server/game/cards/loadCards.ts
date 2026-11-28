import fs = require('node:fs');
import path = require('node:path');
import { createRequire } from 'node:module';
import {isRegisteredCardConstructor} from '../types/cardRegistry.js';
import type {CardRegistry} from '../types/cardRegistry.js';

function loadCards(root: string): CardRegistry {
    const loadModule = createRequire(__filename);
    // Only registered codes are entries; inherited Object names are not scripts.
    const cards = Object.create(null) as CardRegistry;
    function loadDirectory(directory: string) {
        const entries = fs.readdirSync(directory, { withFileTypes: true });
        for(const entry of entries.filter(entry => entry.isFile() && entry.name.endsWith('.js'))) {
            const filename = path.join(directory, entry.name);
            const card: unknown = loadModule(filename);
            if(!isRegisteredCardConstructor(card)) {
                throw new Error(`Invalid card constructor or code in ${filename}`);
            }
            // Preserve existing reprint/variant behavior: the last script wins.
            cards[card.code] = card;
        }
        for(const entry of entries.filter(entry => entry.isDirectory())) {
            loadDirectory(path.join(directory, entry.name));
        }
    }
    for(const entry of fs.readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory())) {
        loadDirectory(path.join(root, entry.name));
    }
    return cards;
}

export = loadCards;
