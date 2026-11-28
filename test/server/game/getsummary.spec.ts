import {game as gameFixture, player} from '../../helpers/fixtures.js';

import {defined} from '../../helpers/assertions.js';

import Game = require('../../../server/game/game.js');
import Player = require('../../../server/game/player.js');
import Spectator = require('../../../server/game/spectator.js');

describe('the Game', () => {
    var game = gameFixture({name: 'Test Game'});
    var player1 = new Player('1', { username: 'Player 1', settings: {} }, true, game);
    var player2 = new Player('2', { username: 'Player 2', settings: {} }, false, game);
    var spectator = new Spectator('3', {username: 'Spectator 1', settings: {}});

    beforeEach(() => {
        game = gameFixture({name: 'Test Game'});
        player1 = new Player('1', {username: 'Player 1', settings: {}}, true, game);
        player2 = new Player('2', {username: 'Player 2', settings: {}}, false, game);
    });

    describe('getSummary function', () => {
        describe('when there are no players', () => {
            it('should return basic empty state', () => {
                var state = defined(game.getSummary(''));

                expect(state.name).toBe('Test Game');
                expect(state.started).toBe(false);
                expect(Object.values(state.players).length).toBe(0);
            });
        });

        describe('when a player joins', () => {
            beforeEach(() => {
                game.playersAndSpectators[player1.name] = player1;
            });

            it('should return basic state for the player', () => {
                var state = defined(game.getSummary(''));

                expect(state.started).toBe(false);
                expect(Object.values(state.players).length).toBe(1);
                expect(state.players[player1.name].name).toBe(player1.name);
            });

            describe('and another player joins', () => {
                beforeEach(() => {
                    game.playersAndSpectators[player2.name] = player2;
                });

                it('should return basic state for both players', () => {
                    var state = defined(game.getSummary(''));

                    expect(state.started).toBe(false);
                    expect(Object.values(state.players).length).toBe(2);
                    expect(state.players[player1.name].name).toBe(player1.name);
                    expect(state.players[player2.name].name).toBe(player2.name);
                });
            });
        });

        describe('when a player has a deck selected', () => {
            beforeEach(() => {
                player1.deck = { name: 'Test Deck' };
                game.playersAndSpectators[player1.name] = player1;
                game.playersAndSpectators[player2.name] = player2;
            });

            describe('who is the current player', () => {
                it('should return a summary of their deck', () => {
                    var state = defined(game.getSummary(player1.name));

                    expect(state.players[player1.name].deck.name).toBe('Test Deck');
                });
            });

            describe('who is not the current player', () => {
                it('should show that the player has a deck but no details', () => {
                    var state = defined(game.getSummary(player2.name));

                    expect(state.players[player1.name].deck).toBeDefined();
                    expect(state.players[player2.name].deck.name).toBe(undefined);
                });
            });
        });

        describe('when there are spectators', () => {
            beforeEach(() => {
                game.playersAndSpectators[player1.name] = player1;
                game.playersAndSpectators[player2.name] = player2;
                game.playersAndSpectators[spectator.name] = spectator;
            });

            it('should show the specators to any player', () => {
                var state = defined(game.getSummary('any'));

                expect(state.spectators).toBeDefined();
                expect(state.spectators.length).toBe(1);
                expect(state.spectators[0].name).toBe(spectator.name);
            });
        });
    });
});
