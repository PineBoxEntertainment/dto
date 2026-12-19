import {game as gameFixture, spiedCard} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';

import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture {
    game: Game;
    card1: WithSpies<DrawCard, 'allowGameAction'>;
    card2: WithSpies<DrawCard, 'allowGameAction'>;
    handler: jasmine.Spy;
}
import Game = require('../../../server/game/game.js');

describe('Game', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = gameFixture({name: 'Test Game'});

        this.card1 = spiedCard(['allowGameAction']);
        this.card2 = spiedCard(['allowGameAction']);
        this.handler = jasmine.createSpy('handler');
    });

    describe('applyGameAction()', function(this: Fixture) {
        describe('when passed a single card', function(this: Fixture) {
            describe('and the action is allowed', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card1.allowGameAction.and.returnValue(true);

                    this.game.applyGameAction('kill', this.card1, this.handler);
                });

                it('should check that the action is allowed on the card', function(this: Fixture) {
                    expect(this.card1.allowGameAction).toHaveBeenCalledWith('kill');
                });

                it('should call the handler callback with the card', function(this: Fixture) {
                    expect(this.handler).toHaveBeenCalledWith(this.card1);
                });
            });

            describe('and the action is not allowed', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card1.allowGameAction.and.returnValue(false);

                    this.game.applyGameAction('kill', this.card1, this.handler);
                });

                it('should not call the handler callback', function(this: Fixture) {
                    expect(this.handler).not.toHaveBeenCalled();
                });
            });
        });

        describe('when passed an array of cards', function(this: Fixture) {
            describe('and the action is allowed for all cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card1.allowGameAction.and.returnValue(true);
                    this.card2.allowGameAction.and.returnValue(true);

                    this.game.applyGameAction('kill', [this.card1, this.card2], this.handler);
                });

                it('should check that the action is allowed on the cards', function(this: Fixture) {
                    expect(this.card1.allowGameAction).toHaveBeenCalledWith('kill');
                    expect(this.card2.allowGameAction).toHaveBeenCalledWith('kill');
                });

                it('should call the handler callback with the cards', function(this: Fixture) {
                    expect(this.handler).toHaveBeenCalledWith([this.card1, this.card2]);
                });
            });

            describe('and the action is not allowed on some of the cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card1.allowGameAction.and.returnValue(false);
                    this.card2.allowGameAction.and.returnValue(true);

                    this.game.applyGameAction('kill', [this.card1, this.card2], this.handler);
                });

                it('should call the handler callback with the allowed cards', function(this: Fixture) {
                    expect(this.handler).toHaveBeenCalledWith([this.card2]);
                });
            });

            describe('and the action is not allowed on any of the cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card1.allowGameAction.and.returnValue(false);
                    this.card2.allowGameAction.and.returnValue(false);

                    this.game.applyGameAction('kill', [this.card1, this.card2], this.handler);
                });

                it('should not call the handler callback', function(this: Fixture) {
                    expect(this.handler).not.toHaveBeenCalled();
                });
            });
        });
    });
});
