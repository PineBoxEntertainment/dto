import {spiedGame, player as playerFixture} from '../../helpers/fixtures.js';
import {spyMethods, type SpyMethods} from '../../helpers/spies.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type DudeCard from '../../../server/game/dudecard.js';
import type {CheckedMenuProperties} from '../../../server/game/types/prompts.js';
type Context = SpyMethods<'doIt' | 'forbiddenMethod'>;
interface Fixture {
    player: Player;
    otherPlayer: Player;
    contextObj: Context;
    properties: CheckedMenuProperties<DrawCard, Context>;
    arg: number;
    prompt: MenuPrompt<DrawCard, Player, Context, Game, number>;
}
import MenuPrompt = require('../../../server/game/gamesteps/menuprompt.js');

describe('the MenuPrompt', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        var game = spiedGame(['raiseEvent', 'isSolo']);

        this.player = spyMethods(playerFixture(game, 'Player 1'), ['addOutfitToTown']);
        this.player.initialise();
        this.otherPlayer = spyMethods(playerFixture(game, 'Player 2'), ['addOutfitToTown']);
        this.otherPlayer.initialise();
        game.playersAndSpectators = {};
        game.playersAndSpectators[this.player.name] = this.player;
        game.playersAndSpectators[this.otherPlayer.name] = this.otherPlayer;

        this.contextObj = {doIt: jasmine.createSpy('doIt'), forbiddenMethod: jasmine.createSpy('forbiddenMethod')};

        this.properties = {
            activePrompt: {
                buttons: [{ command: 'menuButton', text: 'Do it!', method: 'doIt' }]
            }
        };

        this.arg = 123;

        this.prompt = new MenuPrompt<DrawCard, Player, Context, Game, number>(game, this.player, this.contextObj, this.properties);
    });

    describe('the onMenuCommand() function', function(this: Fixture) {
        describe('when the player is not the prompted player', function(this: Fixture) {
            it('should return false', function(this: Fixture) {
                expect(this.prompt.onMenuCommand(this.otherPlayer, this.arg, 'doIt')).toBe(false);
            });

            it('should not complete the prompt', function(this: Fixture) {
                this.prompt.onMenuCommand(this.otherPlayer, this.arg, 'doIt');
                expect(this.prompt.isComplete()).toBe(false);
            });
        });

        describe('when the method does not exist', function(this: Fixture) {
            it('should return false', function(this: Fixture) {
                expect(this.prompt.onMenuCommand(this.player, this.arg, 'unknownMethod')).toBe(false);
            });

            it('should not complete the prompt', function(this: Fixture) {
                this.prompt.onMenuCommand(this.player, this.arg, 'unknownMethod');
                expect(this.prompt.isComplete()).toBe(false);
            });
        });

        describe('when the method exists', function(this: Fixture) {
            describe('when there is no button for the method', function(this: Fixture) {
                it('should not call the specified method on the context object', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, this.arg, 'forbiddenMethod');
                    expect(this.contextObj.forbiddenMethod).not.toHaveBeenCalled();
                });

                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onMenuCommand(this.player, this.arg, 'forbiddenMethod')).toBe(false);
                });

                it('should not complete the prompt', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, this.arg, 'forbiddenMethod');
                    expect(this.prompt.isComplete()).toBe(false);
                });
            });

            describe('when the method has a corresponding button', function(this: Fixture) {
                it('should call the specified method on the context object', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, this.arg, 'doIt');
                    expect(this.contextObj.doIt).toHaveBeenCalledWith(this.player, this.arg, 'doIt');
                });

                describe('when the method returns false', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.contextObj.doIt.and.returnValue(false);
                    });

                    it('should not complete the prompt', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, this.arg, 'doIt');
                        expect(this.prompt.isComplete()).toBe(false);
                    });

                    it('should return true', function(this: Fixture) {
                        expect(this.prompt.onMenuCommand(this.player, this.arg, 'doIt')).toBe(true);
                    });
                });

                describe('when the method returns true', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.contextObj.doIt.and.returnValue(true);
                    });

                    it('should complete the prompt', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, this.arg, 'doIt');
                        expect(this.prompt.isComplete()).toBe(true);
                    });

                    it('should return true', function(this: Fixture) {
                        expect(this.prompt.onMenuCommand(this.player, this.arg, 'doIt')).toBe(true);
                    });
                });
            });
        });
    });
});
