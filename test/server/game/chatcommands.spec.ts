import {spiedPlayer, spiedGame} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';

import type Game = require('../../../server/game/game.js');
import type Player = require('../../../server/game/player.js');

interface Fixture {
    gameSpy: WithSpies<Game, 'addMessage' | 'addAlert' | 'raiseEvent'>;
    playerSpy: WithSpies<Player, 'drawCardsToHand' | 'discardAtRandom' | 'discardFromDrawDeck'>;
    chatCommands: ChatCommands;
}
import ChatCommands = require('../../../server/game/chatcommands.js');

describe('ChatCommands', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['addMessage', 'addAlert', 'raiseEvent']);

        this.playerSpy = spiedPlayer(['drawCardsToHand', 'discardAtRandom', 'discardFromDrawDeck']);
        this.chatCommands = new ChatCommands(this.gameSpy);
    });

    describe('getNumberOrDefault()', function(this: Fixture) {
        describe('with no arguments', function(this: Fixture) {
            it('should return the default', function(this: Fixture) {
                expect(this.chatCommands.getNumberOrDefault('', 1)).toBe(1);
            });
        });

        describe('with a string argument', function(this: Fixture) {
            it('should return the default', function(this: Fixture) {
                expect(this.chatCommands.getNumberOrDefault('test', 1)).toBe(1);
            });
        });

        describe('with a negative argument', function(this: Fixture) {
            it('should return the default', function(this: Fixture) {
                expect(this.chatCommands.getNumberOrDefault('-1', 1)).toBe(1);
            });
        });

        describe('with a valid argument', function(this: Fixture) {
            it('should return the parsed value', function(this: Fixture) {
                expect(this.chatCommands.getNumberOrDefault('3', 1)).toBe(3);
            });
        });
    });

    describe('executeCommand()', function(this: Fixture) {
        describe('with a non-existent command', function(this: Fixture) {
            it('should return false', function(this: Fixture) {
                const result = this.chatCommands.executeCommand(this.playerSpy, '/foo', ['/foo', 'bar']);

                expect(result).toBe(false);
            });
        });

        describe('with a /draw command', function(this: Fixture) {
            describe('with no arguments', function(this: Fixture) {
                it('should draw 1 card', function(this: Fixture) {
                    this.chatCommands.executeCommand(this.playerSpy, '/draw', ['/draw']);

                    expect(this.playerSpy.drawCardsToHand).toHaveBeenCalledWith(1);
                });
            });

            describe('with a string argument', function(this: Fixture) {
                it('should draw 1 card', function(this: Fixture) {
                    this.chatCommands.executeCommand(this.playerSpy, '/draw', ['/draw', 'test']);

                    expect(this.playerSpy.drawCardsToHand).toHaveBeenCalledWith(1);
                });
            });

            describe('with a negative argument', function(this: Fixture) {
                it('should draw 1 card', function(this: Fixture) {
                    this.chatCommands.executeCommand(this.playerSpy, '/draw', ['/draw', '-1']);

                    expect(this.playerSpy.drawCardsToHand).toHaveBeenCalledWith(1);
                });
            });

            describe('with a valid argument', function(this: Fixture) {
                it('should draw the passed amount of cards', function(this: Fixture) {
                    this.chatCommands.executeCommand(this.playerSpy, '/draw', ['/draw', '4']);

                    expect(this.playerSpy.drawCardsToHand).toHaveBeenCalledWith(4);
                });
            });
        });

        describe('with a /discard-random command', function(this: Fixture) {
            describe('with no arguments', function(this: Fixture) {
                it('should discard 1 card', function(this: Fixture) {
                    this.chatCommands.executeCommand(this.playerSpy, '/discard-random', ['/discard-random']);

                    expect(this.playerSpy.discardAtRandom).toHaveBeenCalledWith(1);
                });
            });

            describe('with a string argument', function(this: Fixture) {
                it('should discard 1 card', function(this: Fixture) {
                    this.chatCommands.executeCommand(this.playerSpy, '/discard-random', ['/discard-random', 'test']);

                    expect(this.playerSpy.discardAtRandom).toHaveBeenCalledWith(1);
                });
            });

            describe('with a negative argument', function(this: Fixture) {
                it('should discard 1 card', function(this: Fixture) {
                    this.chatCommands.executeCommand(this.playerSpy, '/discard-random', ['/discard-random', '-1']);

                    expect(this.playerSpy.discardAtRandom).toHaveBeenCalledWith(1);
                });
            });

            describe('with a valid argument', function(this: Fixture) {
                it('should discard the passed amount of cards', function(this: Fixture) {
                    this.chatCommands.executeCommand(this.playerSpy, '/discard-random', ['/discard-random', '3']);

                    expect(this.playerSpy.discardAtRandom).toHaveBeenCalledWith(3);
                });
            });
        });
    });
});
