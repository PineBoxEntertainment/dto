import {player as playerFixture} from '../../helpers/fixtures.js';

import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';

interface Fixture {
    owner: Player;
    card: DrawCard
}
import DrawCard = require('../../../server/game/drawcard.js');

describe('the DrawCard', function(this: Fixture) {
    describe('the hasKeyword() function', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.owner = playerFixture();
            this.card = new DrawCard(this.owner, {});
        });

        it('should return false if no keyword has been added', function(this: Fixture) {
            expect(this.card.hasKeyword('private')).toBe(false);
        });

        it('should return true if a keyword has been added', function(this: Fixture) {
            this.card.addKeyword('private');
            expect(this.card.hasKeyword('private')).toBe(true);
        });

        it('should not be case sensitive', function(this: Fixture) {
            this.card.addKeyword('Deputy');
            expect(this.card.hasKeyword('DePuTy')).toBe(true);
        });

        it('should return true if a keyword has been added more than it has been removed', function(this: Fixture) {
            this.card.addKeyword('private');
            this.card.addKeyword('private');
            this.card.removeKeyword('private');
            expect(this.card.hasKeyword('private')).toBe(true);
        });

        it('should return false if a keyword has been removed more than it has been added', function(this: Fixture) {
            this.card.removeKeyword('private');
            this.card.removeKeyword('private');
            this.card.addKeyword('private');
            expect(this.card.hasKeyword('private')).toBe(false);
        });
    });
});
