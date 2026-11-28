interface Fixture { directory: string; pack: string; }
import fs = require('fs');
import os = require('os');
import path = require('path');
import loadCards = require('../../../server/game/cards/loadCards');

describe('Card registry loader', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.directory = fs.mkdtempSync(path.join(os.tmpdir(), 'townsquare-card-loader-'));
        this.pack = path.join(this.directory, 'pack');
        fs.mkdirSync(this.pack);
    });

    afterEach(function(this: Fixture) {
        const resolved = path.resolve(this.directory);
        if(path.dirname(resolved) !== path.resolve(os.tmpdir()) || !path.basename(resolved).startsWith('townsquare-card-loader-')) {
            throw new Error('Invalid test fixture directory');
        }
        fs.rmSync(resolved, { recursive: true, force: true });
    });

    it('ignores source maps, declarations, and TypeScript sources', function(this: Fixture) {
        fs.writeFileSync(path.join(this.pack, 'Card.js'), 'class Card {} Card.code = \'test-card\'; module.exports = Card;');
        for(const filename of ['Card.js.map', 'Card.d.ts', 'Card.ts', 'notes.txt']) {
            fs.writeFileSync(path.join(this.pack, filename), 'This must never be required');
        }
        expect(Object.keys(loadCards(this.directory))).toEqual(['test-card']);
    });

    it('loads nested expansions and keeps the last duplicate implementation', function(this: Fixture) {
        fs.writeFileSync(path.join(this.pack, 'A.js'), 'class Original {} Original.code = \'duplicate\'; module.exports = Original;');
        const nested = path.join(this.pack, 'nested');
        fs.mkdirSync(nested);
        fs.writeFileSync(path.join(nested, 'Variant.js'), 'class Variant {} Variant.code = \'duplicate\'; module.exports = Variant;');
        expect(loadCards(this.directory).duplicate?.name).toBe('Variant');
    });

    it('rejects invalid runtime exports instead of registering an undefined code', function(this: Fixture) {
        fs.writeFileSync(path.join(this.pack, 'Invalid.js'), 'module.exports = {};');
        expect(() => loadCards(this.directory)).toThrowError(/Invalid card constructor or code/);
    });

    it('rejects constructors whose static code is not a string', function(this: Fixture) {
        fs.writeFileSync(path.join(this.pack, 'InvalidCode.js'), 'class Card {} Card.code = 42; module.exports = Card;');
        expect(() => loadCards(this.directory)).toThrowError(/Invalid card constructor or code/);
    });

    it('returns no implementation for unregistered codes or inherited object names', function(this: Fixture) {
        fs.writeFileSync(path.join(this.pack, 'Card.js'), 'class Card {} Card.code = \'test-card\'; module.exports = Card;');
        const registry = loadCards(this.directory);
        expect(registry.missing).toBeUndefined();
        expect(registry.constructor).toBeUndefined();
        expect(registry.__proto__).toBeUndefined();
    });
});
