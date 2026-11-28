import type { IntegrationContext } from '../../helpers/integrationhelper.js';

interface Fixture extends IntegrationContext {
}
describe('Doomtown time-limit start', function (this: Fixture) {
    integration(function (this: Fixture) {
        beforeEach(function (this: Fixture) {
            this.game.useGameTimeLimit = true;
            this.game.gameTimeLimit = 25;
            const deck = this.buildDeck({ outfitTitle: 'Law Dogs', cardTitles: ['Law Dogs', 'Jake Smiley', 'Tommy Harden'], startingTitles: ['Jake Smiley'] });
            this.player1.selectDeck(deck);
            this.startGame();
        });
        afterEach(function (this: Fixture) {
            if (this.game.timeLimit.timer) {
                clearInterval(this.game.timeLimit.timer);
            }
        });
        it('does not start during setup or before the first lowball hands are revealed', function (this: Fixture) {
            expect(this.game.timeLimit.timeLimitStarted).toBe(false);
            this.flow.completeSetupPhase();
            expect(this.game.currentPhase).toBe('gambling');
            expect(this.game.timeLimit.timeLimitStarted).toBe(false);
        });
        it('starts when the first lowball hands are revealed', function (this: Fixture) {
            this.flow.completeSetupPhase();
            this.flow.completeGamblingPhase();
            expect(this.game.timeLimit.timeLimitStarted).toBe(true);
            expect(this.game.timeLimit.timeLimitStartedAt instanceof Date).toBe(true);
            expect(this.game.timeLimit.timeLimitInSeconds).toBe(1500);
        });
    });
});
// Game.determineWinnerAfterTimeLimitExpired is still an empty gameplay method.
xdescribe('time-limit winner rules', function (this: Fixture) {
    it('determines the winner based on rules', function (this: Fixture) { });
});
