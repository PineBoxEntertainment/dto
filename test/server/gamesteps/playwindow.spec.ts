import {game as gameFixture} from '../../helpers/fixtures.js';
import type DrawCard from '../../../server/game/drawcard.js';
interface Fixture {
    game: Game;
    player1: Player;
    player2: Player;
    prompt: PlayWindow<DrawCard, Player, Game>
}
import PlayWindow = require('../../../server/game/gamesteps/playwindow.js');
import Game = require('../../../server/game/game.js');
import Player = require('../../../server/game/player.js');
import Settings = require('../../../server/settings.js');

describe('PlayWindow', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = gameFixture();
        this.player1 = new Player('1', Settings.getUserWithDefaultsSet({ username: 'Player 1' }), true, this.game);
        this.player2 = new Player('2', Settings.getUserWithDefaultsSet({ username: 'Player 2' }), false, this.game);
        this.player2.firstPlayer = true;
        this.game.playersAndSpectators[this.player1.name] = this.player1;
        this.game.playersAndSpectators[this.player2.name] = this.player2;

        this.prompt = new PlayWindow<DrawCard, Player, Game>(this.game, 'Test Window', 'test');
    });

    it('should prompt in first player order', function(this: Fixture) {
        expect(this.prompt.currentPlayer).toBe(this.player2);
    });

    describe('onDone()', function(this: Fixture) {
        describe('when it is the current player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.onDone(this.player2);
            });

            it('should make the next player be the current player', function(this: Fixture) {
                expect(this.prompt.currentPlayer).toBe(this.player1);
            });
        });

        describe('when it is not the current player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.onDone(this.player1);
            });

            it('should not change the current player', function(this: Fixture) {
                expect(this.prompt.currentPlayer).toBe(this.player2);
            });
        });
    });

    describe('onPass()', function(this: Fixture) {
        describe('when it is the current player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.onPass(this.player2);
            });

            it('should make the next player be the current player', function(this: Fixture) {
                expect(this.prompt.currentPlayer).toBe(this.player1);
            });
        });

        describe('when next player does not pass', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.onPass(this.player2);
                this.prompt.onDone(this.player1);
            });

            it('should change back to the next player', function(this: Fixture) {
                expect(this.prompt.currentPlayer).toBe(this.player2);
            });
        });

        describe('when both players pass', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.onPass(this.player2);
                this.prompt.onPass(this.player1);
            });

            it('should complete the play window', function(this: Fixture) {
                expect(this.prompt.isComplete()).toBe(true);
            });
        });
    });

    describe('markActionAsTaken()', function(this: Fixture) {
        describe('when a player takes an action', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                // Complete the window for player 2
                this.prompt.onPass(this.player2);

                // Player 1 takes an action
                this.prompt.markActionAsTaken(this.player1);
            });

            it('should rotate the current player', function(this: Fixture) {
                expect(this.prompt.currentPlayer).toBe(this.player2);
            });

            it('should re-prompt other players once the current player is done', function(this: Fixture) {
                this.prompt.onDone(this.player2);
                expect(this.prompt.currentPlayer).toBe(this.player1);
                expect(this.prompt.isComplete()).toBe(false);
            });
        });

        describe('when someone other than the current player takes an action', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                // Player 2 is first player, so player 1 takes their action out
                // of turn.
                this.prompt.markActionAsTaken(this.player1);
            });

            it('should rotate the current player', function(this: Fixture) {
                // Since player 1 took their action out of turn, player 2 should
                // be prompted again for their action.
                expect(this.prompt.currentPlayer).toBe(this.player2);
            });
        });
    });

    describe('continue()', function(this: Fixture) {
        describe('when not all players passed', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.onPass(this.player2);
            });

            it('should return false', function(this: Fixture) {
                expect(this.prompt.continue()).toBe(false);
            });
        });

        describe('when not all players are done', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.onDone(this.player2);
            });

            it('should return false', function(this: Fixture) {
                expect(this.prompt.continue()).toBe(false);
            });
        });

        describe('when all players passed', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.prompt.onPass(this.player2);
                this.prompt.onPass(this.player1);
            });

            it('should return true', function(this: Fixture) {
                expect(this.prompt.continue()).toBe(true);
            });
        });

        // TODO M2 check also playWindowOpened and events for opening and closing play windows
    });
});
