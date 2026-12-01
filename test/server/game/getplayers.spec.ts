import {game as gameFixture, player} from '../../helpers/fixtures.js';
import {spyMethods} from '../../helpers/spies.js';

import type Player = require('../../../server/game/player.js');

interface Fixture {
    game: Game;
    notSetPlayer1: Player;
    notSetPlayer2: Player;
    setFalsePlayer1: Player;
    setFalsePlayer2: Player;
    setPlayer1: Player;
    setPlayer2: Player;
    players: Player[];
}
import Game = require('../../../server/game/game.js');

describe('Game', function(this: Fixture) {
    function createPlayerSpy(props: {id: string; name: string; firstPlayer?: boolean}) {
        const spy = spyMethods(player(undefined, props.name), ['isSpectator']);
        Object.assign(spy, { id: props.id, firstPlayer: props.firstPlayer });
        return spy;
    }

    beforeEach(function(this: Fixture) {
        this.game = gameFixture({name: 'Test Game'});

        this.notSetPlayer1 = createPlayerSpy({ id: '1', name: 'test' });
        this.notSetPlayer2 = createPlayerSpy({ id: '2', name: 'test2' });
        this.setFalsePlayer1 = createPlayerSpy({ id: '1', name: 'test', firstPlayer: false });
        this.setFalsePlayer2 = createPlayerSpy({ id: '2', name: 'test2', firstPlayer: false });
        this.setPlayer1 = createPlayerSpy({ id: '1', name: 'test', firstPlayer: true });
        this.setPlayer2 = createPlayerSpy({ id: '2', name: 'test2', firstPlayer: true });
    });

    describe('getPlayersInFirstPlayerOrder()', function(this: Fixture) {
        describe('when there are no players', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.players = this.game.getPlayersInFirstPlayerOrder();
            });

            it('should return an empty list', function(this: Fixture) {
                expect(this.players.length).toBe(0);
            });
        });

        describe('when there is one player', function(this: Fixture) {
            describe('and first player is not set yet', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.game.playersAndSpectators['test1'] = this.notSetPlayer1;

                    this.players = this.game.getPlayersInFirstPlayerOrder();
                });

                it('should return the player', function(this: Fixture) {
                    expect(this.players[0]).toBe(this.notSetPlayer1);
                });
            });

            describe('and the first player is set', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.game.playersAndSpectators['test1'] = this.setPlayer1;

                    this.players = this.game.getPlayersInFirstPlayerOrder();
                });

                it('should return the player', function(this: Fixture) {
                    expect(this.players[0]).toBe(this.setPlayer1);
                });
            });
        });

        describe('when there are two players', function(this: Fixture) {
            describe('and first player is not set', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.game.playersAndSpectators['test1'] = this.notSetPlayer1;
                    this.game.playersAndSpectators['test2'] = this.notSetPlayer2;

                    this.players = this.game.getPlayersInFirstPlayerOrder();
                });

                it('should return the players in key order', function(this: Fixture) {
                    expect(this.players[0]).toBe(this.notSetPlayer1);
                    expect(this.players[1]).toBe(this.notSetPlayer2);
                });
            });

            describe('when player 1 is first player', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.game.playersAndSpectators['test1'] = this.setPlayer1;
                    this.game.playersAndSpectators['test2'] = this.notSetPlayer2;

                    this.players = this.game.getPlayersInFirstPlayerOrder();
                });

                it('should return player 1 then player 2', function(this: Fixture) {
                    this.game.playersAndSpectators['test1'] = this.setPlayer1;
                    expect(this.players[0]).toBe(this.setPlayer1);
                    expect(this.players[1]).toBe(this.notSetPlayer2);
                });
            });

            describe('when player 2 is first player', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.game.playersAndSpectators['test1'] = this.notSetPlayer1;
                    this.game.playersAndSpectators['test2'] = this.setPlayer2;

                    this.players = this.game.getPlayersInFirstPlayerOrder();
                });

                it('should return player 2 then player 1', function(this: Fixture) {
                    expect(this.players[0]).toBe(this.setPlayer2);
                    expect(this.players[1]).toBe(this.notSetPlayer1);
                });
            });

            describe('when player 2 is first player and player 1 is explicitly not first player', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.game.playersAndSpectators['test1'] = this.setFalsePlayer1;
                    this.game.playersAndSpectators['test2'] = this.setPlayer2;

                    this.players = this.game.getPlayersInFirstPlayerOrder();
                });

                it('should return player 2 then player 1', function(this: Fixture) {
                    expect(this.players[0]).toBe(this.setPlayer2);
                    expect(this.players[1]).toBe(this.setFalsePlayer1);
                });
            });
        });
    });
});
