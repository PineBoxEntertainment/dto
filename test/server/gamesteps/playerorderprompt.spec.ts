import {spiedGame, spiedPlayer} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type DudeCard from '../../../server/game/dudecard.js';
import type {PromptData} from '../../../server/game/types/prompts.js';
interface Fixture {
    player1: Player;
    player2: Player;
    game: WithSpies<Game, 'getPlayers' | 'getPlayersInFirstPlayerOrder' | 'isSolo'>;
    activePrompt: PromptData<DrawCard>;
    waitingPrompt: PromptData<DrawCard>;
    prompt: PlayerOrderPrompt<DrawCard, Player, Game>;
}
import PlayerOrderPrompt = require('../../../server/game/gamesteps/playerorderprompt.js');

describe('the PlayerOrderPrompt', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.activePrompt = {menuTitle: 'Active'};
        this.waitingPrompt = {menuTitle: 'Waiting'};

        this.game = spiedGame(['getPlayers', 'getPlayersInFirstPlayerOrder', 'isSolo']);
        this.player1 = spiedPlayer(['setPrompt', 'cancelPrompt']);
        this.player2 = spiedPlayer(['setPrompt', 'cancelPrompt']);

        this.game.getPlayers.and.returnValue([this.player1, this.player2]);
        this.game.getPlayersInFirstPlayerOrder.and.returnValue([this.player2, this.player1]);

        this.prompt = new PlayerOrderPrompt<DrawCard, Player, Game>(this.game);
        spyOn(this.prompt, 'activePrompt').and.returnValue(this.activePrompt);
        spyOn(this.prompt, 'waitingPrompt').and.returnValue(this.waitingPrompt);
    });

    describe('the continue() function', function(this: Fixture) {
        describe('when there is a skip condition', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                spyOn(this.prompt, 'skipCondition').and.callFake((p: Player | null | undefined) => p === this.player2);
            });

            it('should skip over the matching players', function(this: Fixture) {
                this.prompt.continue();
                expect(this.prompt.currentPlayer).toBe(this.player1);
            });
        });

        describe('when the prompt is incomplete', function(this: Fixture) {
            it('should prompt players in first-player order', function(this: Fixture) {
                this.prompt.continue();
                expect(this.prompt.currentPlayer).toBe(this.player2);
            });

            it('should give the active prompt to the current player', function(this: Fixture) {
                this.prompt.continue();
                expect(this.player2.setPrompt).toHaveBeenCalledWith(this.activePrompt);
            });

            it('should give the waiting prompt to the remaining players', function(this: Fixture) {
                this.prompt.continue();
                expect(this.player1.setPrompt).toHaveBeenCalledWith(this.waitingPrompt);
            });

            it('should return false', function(this: Fixture) {
                expect(this.prompt.continue()).toBe(false);
            });
        });

        describe('when each player has been completed', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.completePlayer();
                this.prompt.completePlayer();
            });

            it('should set the cancel prompts for each player', function(this: Fixture) {
                this.prompt.continue();
                expect(this.player1.cancelPrompt).toHaveBeenCalled();
                expect(this.player2.cancelPrompt).toHaveBeenCalled();
            });

            it('should return true', function(this: Fixture) {
                expect(this.prompt.continue()).toBe(true);
            });
        });

        describe('when the first player order changes after construction', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.getPlayersInFirstPlayerOrder.and.returnValue([this.player1, this.player2]);
            });

            it('should prompt players in the current first-player order', function(this: Fixture) {
                this.prompt.continue();
                expect(this.prompt.currentPlayer).toBe(this.player1);
            });

            it('should give the active prompt to the current player', function(this: Fixture) {
                this.prompt.continue();
                expect(this.player1.setPrompt).toHaveBeenCalledWith(this.activePrompt);
            });

            it('should give the waiting prompt to the remaining players', function(this: Fixture) {
                this.prompt.continue();
                expect(this.player2.setPrompt).toHaveBeenCalledWith(this.waitingPrompt);
            });

            it('should return false', function(this: Fixture) {
                expect(this.prompt.continue()).toBe(false);
            });
        });
    });
});
