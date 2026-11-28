import {dude, numeric} from '../../helpers/assertions.js';
import type { IntegrationContext } from '../../helpers/integrationhelper.js';
import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture extends IntegrationContext {
    jake: DrawCard;
    tommy: DrawCard;
    beforeInfluence: number;
}
import Effects = require('../../../server/game/effects.js');
describe('Doomtown lasting effects on a group of dudes', function (this: Fixture) {
    integration(function (this: Fixture) {
        beforeEach(function (this: Fixture) {
            const deck = this.buildDeck({
                outfitTitle: 'Law Dogs', cardTitles: ['Law Dogs', 'Jake Smiley', 'Tommy Harden'],
                startingTitles: ['Jake Smiley']
            });
            this.player1.selectDeck(deck);
            this.startGame();
            this.skipToHighNoonPhase();
            [this.jake] = this.player1.filterCardsByName('Jake Smiley', 'play area');
            [this.tommy] = this.player1.filterCardsByName('Tommy Harden');
            this.player1.dragCard(this.tommy, 'hand');
            this.beforeInfluence = numeric(this.jake.influence);
            this.game.addEffect(this.jake, {
                duration: 'untilEndOfRound', match: card => card.getType() === 'dude',
                effect: Effects.modifyInfluence(1)
            });
        });
        it('applies to current and newly entering dudes until the round ends', function (this: Fixture) {
            expect(this.jake.influence).toBe(this.beforeInfluence + 1);
            const original = numeric(this.tommy.influence);
            this.player1.dragCard(this.tommy, 'play area');
            this.player1.clickPrompt('No');
            expect(this.tommy.influence).toBe(original + 1);
            this.game.effectEngine.onRoundEnded();
            expect(this.jake.influence).toBe(this.beforeInfluence);
            expect(this.tommy.influence).toBe(original);
        });
        it('removes a leaving target without removing the effect from other dudes', function (this: Fixture) {
            const original = numeric(this.tommy.influence);
            this.player1.dragCard(this.tommy, 'play area');
            this.player1.clickPrompt('No');
            this.player1.dragCard(this.tommy, 'hand');
            expect(this.tommy.influence).toBe(original);
            expect(this.jake.influence).toBe(this.beforeInfluence + 1);
            this.game.effectEngine.onRoundEnded();
            expect(this.tommy.influence).toBe(original);
            expect(this.jake.influence).toBe(this.beforeInfluence);
        });
    });
});
const { Tokens } = require('../../../server/game/Constants');
xdescribe('effects', function (this: Fixture) {
    describe('lasting effects', function (this: Fixture) {
        describe('when the lasting effect targets a game position', function (this: Fixture) {
            it('should apply to any new cards in that position', function (this: Fixture) { });
            it('should unapply from any new cards that leave that position', function (this: Fixture) { });
        });
        describe('when losing immunity during a lasting effect', function (this: Fixture) {
            it('should apply the previously immune effect', function (this: Fixture) { });
        });
        describe('when gaining immunity after a lasting effect is applied', function (this: Fixture) {
            it('should not remove the previously applied effect', function (this: Fixture) { });
        });
        describe('when a card leaves and re-enters play', function (this: Fixture) {
            it('should not re-apply the previously applied effect', function (this: Fixture) { });
        });
    });
    describe('when blanking / unblanking a dynamically calculated conditional effect', function (this: Fixture) {
        it('should not crash when the blank wears off', function (this: Fixture) { });
    });
    describe('when/until phase ends vs at end of phase', function (this: Fixture) {
        it('should apply when/until effects before at the end of phase effects', function (this: Fixture) { });
    });
    describe('persistant effects on plots', function (this: Fixture) {
        describe('when the plot is active', function (this: Fixture) {
            it('should apply the effect', function (this: Fixture) { });
        });
        describe('when the plot is not active', function (this: Fixture) {
            it('should not apply the effect', function (this: Fixture) { });
        });
    });
    describe('parent dependent "while attached" effects while being discarded', function (this: Fixture) {
        it('should not crash', function (this: Fixture) { });
    });
});
