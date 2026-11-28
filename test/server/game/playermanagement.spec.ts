import {game as gameFixture, player} from '../../helpers/fixtures.js';
import {spyObject, type SpyMethods} from '../../helpers/spies.js';

import {socket} from '../../helpers/socketFixture.js';
import {defined} from '../../helpers/assertions.js';

interface Fixture {
    game: Game;
    gameRouter: SpyMethods<'playerLeft' | 'gameWon' | 'handleError' | 'rematch'>;
    result: boolean;
}
import Game = require('../../../server/game/game.js');

describe('Game', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameRouter = spyObject('gameRouter', ['playerLeft', 'gameWon', 'handleError', 'rematch']);
        this.game = gameFixture({allowSpectators: true}, {router: this.gameRouter});
    });

    describe('join()', function(this: Fixture) {
        describe('when the game has not started and there are not enough players', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.result = this.game.join('1', { username: 'foo', settings: {} });
            });

            it('should add the player', function(this: Fixture) {
                expect(this.game.playersAndSpectators['foo']).toBeDefined();
                expect(this.game.playersAndSpectators['foo'].id).toBe('1');
            });

            it('should return true', function(this: Fixture) {
                expect(this.result).toBe(true);
            });
        });

        describe('when the game has started', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.started = true;
                this.result = this.game.join('1', { username: 'foo', settings: {} });
            });

            it('should not add the player', function(this: Fixture) {
                expect(this.game.playersAndSpectators['foo']).toBeUndefined();
            });

            it('should return false', function(this: Fixture) {
                expect(this.result).toBe(false);
            });
        });

        describe('when the game already has two players', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.join('1', { username: 'foo', settings: {} });
                this.game.join('2', { username: 'bar', settings: {} });
                this.result = this.game.join('3', { username: 'baz', settings: {} });
            });

            it('should not add the player', function(this: Fixture) {
                expect(this.game.playersAndSpectators['baz']).toBeUndefined();
            });

            it('should return false', function(this: Fixture) {
                expect(this.result).toBe(false);
            });
        });
    });

    describe('watch()', function(this: Fixture) {
        describe('when spectators are allowed', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.allowSpectators = true;
                this.result = this.game.watch('1', { username: 'foo', settings: {} });
            });

            it('should add the spectator', function(this: Fixture) {
                expect(this.game.playersAndSpectators['foo']).toBeDefined();
                expect(this.game.playersAndSpectators['foo'].id).toBe('1');
                expect(this.game.playersAndSpectators['foo'].constructor.name).toBe('Spectator');
            });

            it('should return true', function(this: Fixture) {
                expect(this.result).toBe(true);
            });
        });

        describe('when spectators are forbidden', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.allowSpectators = false;
                this.result = this.game.watch('1', { username: 'foo', settings: {} });
            });

            it('should not add the spectator', function(this: Fixture) {
                expect(this.game.playersAndSpectators['foo']).toBeUndefined();
            });

            it('should return false', function(this: Fixture) {
                expect(this.result).toBe(false);
            });
        });
    });

    describe('leave()', function(this: Fixture) {
        describe('when the user is not part of the game', function(this: Fixture) {
            it('should not crash', function(this: Fixture) {
                expect(() => this.game.leave('nothere')).not.toThrow();
            });
        });

        describe('when the user is a player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.join('1', { username: 'foo', settings: {} });
            });

            describe('when the game has not started', function(this: Fixture) {
                it('should delete the player', function(this: Fixture) {
                    this.game.leave('foo');
                    expect(this.game.playersAndSpectators['foo']).toBeUndefined();
                });
            });

            describe('when the game has started', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.game.started = true;
                });

                describe('and the game has not finished', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.game.finishedAt = undefined;
                        this.game.leave('foo');
                    });

                    it('should mark the player as left', function(this: Fixture) {
                        this.game.leave('foo');
                        expect(this.game.playersAndSpectators['foo'].left).toBe(true);
                    });

                    it('should set the finishedAt property', function(this: Fixture) {
                        expect(this.game.finishedAt).toBeDefined();
                    });
                });
            });
        });

        describe('when the user is a spectator', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.watch('1', { username: 'foo', settings: {} });
                this.game.leave('foo');
            });

            it('should delete the spectator', function(this: Fixture) {
                expect(this.game.playersAndSpectators['foo']).toBeUndefined();
            });

            it('should not notify the router', function(this: Fixture) {
                expect(this.gameRouter.playerLeft).not.toHaveBeenCalled();
            });
        });
    });

    describe('disconnect()', function(this: Fixture) {
        describe('when the user is not part of the game', function(this: Fixture) {
            it('should not crash', function(this: Fixture) {
                expect(() => this.game.disconnect('nothere')).not.toThrow();
            });
        });

        describe('when the user is a player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.join('1', { username: 'foo', settings: {} });
            });

            it('should mark the player as disconnected', function(this: Fixture) {
                this.game.disconnect('foo');
                expect(this.game.playersAndSpectators['foo'].disconnectedAt).not.toBe(undefined);
            });
        });

        describe('when the user is a spectator', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.watch('1', { username: 'foo', settings: {} });
                this.game.disconnect('foo');
            });

            it('should delete the spectator', function(this: Fixture) {
                expect(this.game.playersAndSpectators['foo']).toBeUndefined();
            });
        });
    });

    describe('reconnect()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.game.join('1', { username: 'foo', settings: {} });
            this.game.disconnect('foo');
            this.game.reconnect(socket('2'), 'foo');
        });

        it('should not crash when the user is not part of the game', function(this: Fixture) {
            expect(() => this.game.reconnect(socket('ignored'), 'nothere')).not.toThrow();
        });

        it('should set the new socket ID on the player', function(this: Fixture) {
            expect(defined(this.game.getPlayerByName('foo')).socket?.id).toBe('2');
        });

        it('should mark the player as no longer disconnected', function(this: Fixture) {
            expect(this.game.playersAndSpectators['foo'].disconnectedAt).toBe(undefined);
        });
    });

    describe('isEmpty()', function(this: Fixture) {
        describe('when there are no players', function(this: Fixture) {
            it('should return true', function(this: Fixture) {
                expect(this.game.isEmpty()).toBe(true);
            });
        });

        describe('when there are players and spectators', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.join('1', { username: 'foo', settings: {} });
                this.game.join('2', { username: 'bar', settings: {} });
                this.game.watch('3', { username: 'baz', settings: {} });
            });

            it('should return false', function(this: Fixture) {
                expect(this.game.isEmpty()).toBe(false);
            });

            it('should return false if there is at least one player', function(this: Fixture) {
                this.game.disconnect('foo');
                this.game.leave('baz');
                expect(this.game.isEmpty()).toBe(false);
            });

            it('should return false if there is at least one spectator', function(this: Fixture) {
                this.game.leave('foo');
                this.game.disconnect('bar');
                expect(this.game.isEmpty()).toBe(false);
            });

            it('should return true if everyone has left or disconnected', function(this: Fixture) {
                this.game.leave('foo');
                this.game.leave('bar');
                this.game.leave('baz');
                expect(this.game.isEmpty()).toBe(true);
            });
        });
    });

    describe('hasActivePlayer()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.game.join('1', { username: 'foo', settings: {} });
        });

        it('should return falsy if the player is not in the game', function(this: Fixture) {
            expect(this.game.hasActivePlayer('nothere')).toBeFalsy();
        });

        it('should return true if the player is active', function(this: Fixture) {
            expect(this.game.hasActivePlayer('foo')).toBe(true);
        });

        it('should return true if the player is active but disconnected', function(this: Fixture) {
            this.game.disconnect('foo');
            expect(this.game.hasActivePlayer('foo')).toBe(true);
        });

        it('should return falsy if the player has left', function(this: Fixture) {
            this.game.leave('foo');
            expect(this.game.hasActivePlayer('foo')).toBeFalsy();
        });
    });
});
