import {defined} from '../../helpers/assertions.js';
import type { IntegrationContext } from '../../helpers/integrationhelper.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Game = require('../../../server/game/game.js');

interface Fixture extends IntegrationContext {
    reserves: DrawCard;
    action: DrawCard['abilities']['actions'][number];
    originalGhostRock: number;
    window: NonNullable<Game['currentPlayWindow']>;
    cancellations: number;
}
describe('playing actions', function (this: Fixture) {
    integration({ numOfPlayers: 2 }, function (this: Fixture) {
        beforeEach(function (this: Fixture) {
            const deck = this.buildDeck({ outfitTitle: 'Law Dogs', cardTitles: ['Jake Smiley', 'Reserves'], startingTitles: ['Jake Smiley'] });
            this.player1.selectDeck(deck);
            this.player2.selectDeck(deck);
            this.startGame();
            this.skipToHighNoonPhase();
            this.reserves = this.player1.findCardByName('Reserves');
            this.player1Object.moveCard(this.reserves, 'hand');
            this.game.continue();
            this.action = this.reserves.abilities.actions[0];
            this.originalGhostRock = this.player1Object.ghostrock;
            this.window = defined(this.game.currentPlayWindow);
            if (this.window.currentPlayer === this.player2Object) {
                this.player2.clickPrompt('Pass');
            }
            expect(this.window.currentPlayer).toBe(this.player1Object);
            spyOn(this.window, 'markActionAsTaken').and.callThrough();
        });
        describe('when playing an action', function (this: Fixture) {
            beforeEach(function (this: Fixture) {
                this.player1.clickMenu(this.reserves, 'Use ability');
            });
            it('should count as having played the action', function (this: Fixture) {
                expect(this.window.markActionAsTaken).toHaveBeenCalledWith(this.player1Object);
            });
            it('applies the effect and disposes of the played card', function (this: Fixture) {
                expect(this.player1Object.ghostrock).toBe(this.originalGhostRock + 1);
                expect(this.reserves.location).toBe('discard pile');
            });
        });
        describe('when cancelling the effects of an action', function (this: Fixture) {
            beforeEach(function (this: Fixture) {
                this.cancellations = 0;
                // Isolate resolver cancellation from a second card's costs.
                this.game.beforeEventHandlers.onAbilityResolutionStarted = [{
                        condition: event => 'ability' in event && event.ability === this.action,
                        handler: event => {
                            this.cancellations += 1;
                            this.action.cancel(true);
                        }, useOnce: true
                    }];
                this.player1.clickMenu(this.reserves, 'Use ability');
            });
            it('should not prompt to cancel the action again', function (this: Fixture) {
                this.game.continue();
                expect(this.cancellations).toBe(1);
                expect(this.action.cancelled).toBe(false);
                expect(this.game.currentAbilityContext?.resolutionStage).toBe('framework');
            });
            it('should still count as having played the action', function (this: Fixture) {
                expect(this.window.markActionAsTaken).toHaveBeenCalledWith(this.player1Object);
            });
            it('skips the effect and still disposes of the played card', function (this: Fixture) {
                expect(this.player1Object.ghostrock).toBe(this.originalGhostRock);
                expect(this.reserves.location).toBe('discard pile');
            });
        });
        xdescribe('when an action becomes an attachment', function (this: Fixture) {
            it('should count as playing an action', function (this: Fixture) { });
        });
    });
});
