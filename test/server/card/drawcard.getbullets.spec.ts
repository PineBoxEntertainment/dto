import {player as playerFixture, spiedGame} from '../../helpers/fixtures.js';

import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';

interface Fixture {
    game: Game;
    player: Player;
    card: DrawCard
}
import DrawCard = require('../../../server/game/drawcard.js');

describe('DrawCard', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['raiseEvent', 'applyGameAction']);
        this.player = playerFixture(this.game);
        this.player.game = this.game;
        this.card = new DrawCard(this.player, { bullets: 3 });
    });

    describe('get bullets', function(this: Fixture) {
        describe('when the bullets has been modified', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.modifyBullets(1);
            });

            it('should return the modified bullets', function(this: Fixture) {
                expect(this.card.bullets).toBe(4);
            });
        });

        describe('when the bullets has been modified below 0', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.modifyBullets(-4);
            });

            it('should return 0', function(this: Fixture) {
                expect(this.card.currentBullets).toBe(-1);
                expect(this.card.bullets).toBe(0);
            });
        });

        describe('when requesting printed bullets', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.modifyBullets(1);
            });

            it('should return the base bullets', function(this: Fixture) {
                expect(this.card.getPrintedStat('bullets')).toBe(3);
            });
        });
    });
});
