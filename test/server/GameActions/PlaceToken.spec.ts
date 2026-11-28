import {spiedCard, spiedGame, card} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');

import type Game = require('../../../server/game/game.js');
interface Fixture {
    props: Parameters<typeof PlaceToken.createEvent>[0];
    event: ReturnType<typeof PlaceToken.createEvent>;
    cardSpy: WithSpies<DrawCard, 'allowGameAction' | 'modifyToken'>;
    gameSpy: WithSpies<Game, 'checkWinCondition'>;
}
import PlaceToken = require('../../../server/game/GameActions/PlaceToken');

describe('PlaceToken', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['checkWinCondition']);
        this.cardSpy = spiedCard(['allowGameAction', 'modifyToken']);
        this.cardSpy.location = 'play area';
        this.props = { card: this.cardSpy, token: 'TOKEN_TYPE', amount: 2 };
    });

    describe('allow()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.cardSpy.allowGameAction.and.returnValue(true);
        });

        describe('when the card is in play area', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'play area';
            });

            it('returns true', function(this: Fixture) {
                expect(PlaceToken.allow(this.props)).toBe(true);
            });
        });

        describe('when the card is out of play', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'dead pile';
            });

            it('returns false', function(this: Fixture) {
                expect(PlaceToken.allow(this.props)).toBe(false);
            });
        });

        describe('when amount is not positive', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.props.amount = 0;
            });

            it('returns false', function(this: Fixture) {
                expect(PlaceToken.allow(this.props)).toBe(false);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = PlaceToken.createEvent(this.props);
        });

        it('creates an onTokenPlaced event', function(this: Fixture) {
            expect(this.event.name).toBe('onTokenPlaced');
            expect(this.event.card).toBe(this.cardSpy);
            expect(this.event.token).toBe('TOKEN_TYPE');
            expect(this.event.amount).toBe(2);
        });

        describe('the event handler', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.executeHandler();
            });

            it('adds the token to the card', function(this: Fixture) {
                expect(this.cardSpy.modifyToken).toHaveBeenCalledWith('TOKEN_TYPE', 2);
            });
        });
    });
});
