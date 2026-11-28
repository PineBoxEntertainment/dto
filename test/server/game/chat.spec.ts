import {game as gameFixture, player, spiedPlayer} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';

import type Player = require('../../../server/game/player.js');
import type ChatCommands = require('../../../server/game/chatcommands.js');
import type GameChat = require('../../../server/game/gamechat.js');
interface Fixture {
    game: Game;
    player: WithSpies<Player, 'isSpectator'>;
    chatCommands: WithSpies<ChatCommands, 'executeCommand'>;
    gameChat: WithSpies<GameChat, 'addChatMessage'>;
}
import Game = require('../../../server/game/game.js');

describe('Game', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = gameFixture({name: 'Test Game'});

        this.player = spiedPlayer(['isSpectator']);
        this.player.name = 'Player 1';

        this.game.playersAndSpectators[this.player.name] = this.player;

        this.chatCommands = spyMethods(this.game.chatCommands, ['executeCommand']);
        this.gameChat = spyMethods(this.game.gameChat, ['addChatMessage']);
        this.chatCommands.executeCommand.and.returnValue(false);

    });

    describe('chat()', function(this: Fixture) {
        describe('when called by a player not in the game', function(this: Fixture) {
            it('should not add any chat messages', function(this: Fixture) {
                this.game.chat('notinthegame', 'Test Message');

                expect(this.gameChat.addChatMessage).not.toHaveBeenCalled();
            });
        });

        describe('when called by a player in the game', function(this: Fixture) {
            describe('and the message is a command', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.chatCommands.executeCommand.and.returnValue(true);

                    this.game.chat(this.player.name, '/this is a command');
                });

                it('should execute the command', function(this: Fixture) {
                    expect(this.chatCommands.executeCommand).toHaveBeenCalledWith(this.player, '/this', ['/this', 'is', 'a', 'command']);
                });

                it('should not add any chat messages', function(this: Fixture) {
                    expect(this.gameChat.addChatMessage).not.toHaveBeenCalled();
                });
            });

            describe('and the message is a not a valid command', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.chatCommands.executeCommand.and.returnValue(false);

                    this.game.chat(this.player.name, 'this is a message');
                });

                it('should add the chat messages', function(this: Fixture) {
                    expect(this.gameChat.addChatMessage).toHaveBeenCalledWith(jasmine.any(String), this.player, 'this is a message');
                });
            });
        });

        describe('when called by a spectator in the game', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.player.isSpectator.and.returnValue(true);
            });

            describe('and the message is a command', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.chatCommands.executeCommand.and.returnValue(true);

                    this.game.chat(this.player.name, '/this is a command');
                });

                it('should not execute the command', function(this: Fixture) {
                    expect(this.chatCommands.executeCommand).not.toHaveBeenCalled();
                });

                it('should add it as a chat messages', function(this: Fixture) {
                    expect(this.gameChat.addChatMessage).toHaveBeenCalledWith(jasmine.any(String), this.player, '/this is a command');
                });
            });

            describe('and the message is a not a valid command', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.chatCommands.executeCommand.and.returnValue(false);

                    this.game.chat(this.player.name, 'this is a message');
                });

                it('should add the chat messages', function(this: Fixture) {
                    expect(this.gameChat.addChatMessage).toHaveBeenCalledWith(jasmine.any(String), this.player, 'this is a message');
                });
            });
        });
    });
});
