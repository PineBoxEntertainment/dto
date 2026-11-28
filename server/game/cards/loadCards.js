const fs = require('fs');
const path = require('path');

function loadCards(root) {
    const cards = {};
    function loadDirectory(directory) {
        const entries = fs.readdirSync(directory, { withFileTypes: true });
        for(const entry of entries.filter(entry => entry.isFile() && entry.name.endsWith('.js'))) {
            const filename = path.join(directory, entry.name);
            const card = require(filename);
            if(typeof card !== 'function' || typeof card.code !== 'string') {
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

module.exports = loadCards;
