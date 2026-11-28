import {spiedGame, spiedPlayer} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type DudeCard from '../../../server/game/dudecard.js';
import type {PromptData} from '../../../server/game/types/prompts.js';
interface Fixture {
    player1: WithSpies<Player, 'setPrompt' | 'cancelPrompt'>;
    player2: WithSpies<Player, 'setPrompt' | 'cancelPrompt'>;
    game: WithSpies<Game, 'getPlayers' | 'isSolo'>;
    activePrompt: PromptData<DrawCard> & {promptId?: string
}; waitingPrompt: PromptData<DrawCard>;
 prompt: WithSpies<UiPrompt<DrawCard, Player, Game>, 'activePrompt' | 'waitingPrompt' | 'activeCondition'>;
}
import UiPrompt = require('../../../server/game/gamesteps/uiprompt.js');

describe('the UiPrompt', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.player1 = spiedPlayer(['setPrompt', 'cancelPrompt']);
        this.player2 = spiedPlayer(['setPrompt', 'cancelPrompt']);

        this.game = spiedGame(['getPlayers', 'isSolo']);
        this.game.getPlayers.and.returnValue([this.player1, this.player2]);

        this.activePrompt = {
            menuTitle: 'Do stuff',
            buttons: [
                { command: 'command', text: 'Do It', arg: 'foo' }
            ]
        };
        this.waitingPrompt = {};

        this.prompt = spyMethods(new UiPrompt<DrawCard, Player, Game>(this.game), ['activePrompt', 'waitingPrompt', 'activeCondition']);
        this.prompt.activePrompt.and.returnValue(this.activePrompt);
        this.prompt.waitingPrompt.and.returnValue(this.waitingPrompt);
        this.prompt.activeCondition.and.callFake((player: Player) => {
            return player === this.player2;
        });
    });

    describe('the continue() function', function(this: Fixture) {
        describe('when the prompt is incomplete', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                spyOn(this.prompt, 'isComplete').and.returnValue(false);
            });

            it('should set the active prompt for players meeting the active condition', function(this: Fixture) {
                this.activePrompt.promptId = this.prompt.promptId;
                this.prompt.continue();
                expect(this.player2.setPrompt).toHaveBeenCalledWith(this.activePrompt);
            });

            it('should default the command for any buttons on the active prompt', function(this: Fixture) {
                this.prompt.activePrompt.and.returnValue({ buttons: [{ text: 'foo' }] });
                this.prompt.continue();
                expect(this.player2.setPrompt).toHaveBeenCalledWith({ buttons: [{ command: 'menuButton', text: 'foo', promptId: this.prompt.promptId }] });
            });

            it('should set the waiting prompt for players that do not meet the active condition', function(this: Fixture) {
                this.prompt.continue();
                expect(this.player1.setPrompt).toHaveBeenCalledWith(this.waitingPrompt);
            });

            it('should return false', function(this: Fixture) {
                expect(this.prompt.continue()).toBe(false);
            });
        });

        describe('when the prompt is complete', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                spyOn(this.prompt, 'isComplete').and.returnValue(true);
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
    });
});
