const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const JsonCardSource = require('../../dist/server/scripts/fetchdata/JsonCardSource');
const { decks } = require('../../dist/server/scripts/data');

const directory = path.join(__dirname, '..');
const source = new JsonCardSource(directory);
const codes = new Set(source.cards.map(card => card.code));
const packs = new Set(source.packs.map(pack => pack.code));
assert.equal(codes.size, source.cards.length, 'Duplicate card code');
assert.equal(packs.size, source.packs.length, 'Duplicate pack code');
for(const card of source.cards) {
    assert(packs.has(card.pack_code), 'Unknown pack for ' + card.code);
}
const standalone = decks(JSON.parse(fs.readFileSync(path.join(directory, 'standalone-decks.json'), 'utf8')));
for(const deck of standalone) {
    for(const card of [deck.outfit, deck.legend, ...deck.drawCards.map(entry => entry.card)]) {
        if(card) { assert(codes.has(card.code), 'Unknown card in ' + deck.name + ': ' + card.code); }
    }
}
console.info(`Validated ${codes.size} cards, ${packs.size} packs and ${standalone.length} standalone decks`);
