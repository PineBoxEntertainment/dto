import {spiedCard, spiedPlayer, card} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Player = require('../../../server/game/player.js');

interface Fixture {
    props: Parameters<typeof ReturnCardToHand.createEvent>[0];
    event: ReturnType<typeof ReturnCardToHand.createEvent>;
    cardSpy: WithSpies<DrawCard, 'allowGameAction' | 'createSnapshot'>;
    playerSpy: WithSpies<Player, 'moveCard'>;
    snapshot: DrawCard;
}
import ReturnCardToHand = require('../../../server/game/GameActions/ReturnCardToHand');

describe('ReturnCardToHand', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.playerSpy = spiedPlayer(['moveCard']);
        this.cardSpy = spiedCard(['allowGameAction', 'createSnapshot']);
        this.cardSpy.controller = this.playerSpy;
        this.props = { card: this.cardSpy };
    });

    describe('allow()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.cardSpy.allowGameAction.and.returnValue(true);
        });

        for(const location of ['dead pile', 'discard pile', 'play area'] as const) {
            describe(`when the card is in ${location}`, function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardSpy.location = location;
                });

                it('returns true', function(this: Fixture) {
                    expect(ReturnCardToHand.allow(this.props)).toBe(true);
                });
            });
        }

        describe('when the card is not in a returnable area', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'hand';
            });

            it('returns false', function(this: Fixture) {
                expect(ReturnCardToHand.allow(this.props)).toBe(false);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = ReturnCardToHand.createEvent(this.props);
        });

        it('creates a onCardReturnedToHand event', function(this: Fixture) {
            expect(this.event.name).toBe('onCardReturnedToHand');
            expect(this.event.card).toBe(this.cardSpy);
        });

        describe('the event handler', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.snapshot = card(this.playerSpy, {title: 'snapshot'});
                this.cardSpy.createSnapshot.and.returnValue(this.snapshot);
                this.event.executeHandler();
            });

            it('sets the card snapshot on the event', function(this: Fixture) {
                expect(this.event.cardStateWhenReturned).toBe(this.snapshot);
            });

            it('moves the card to hand', function(this: Fixture) {
                expect(this.playerSpy.moveCard).toHaveBeenCalledWith(this.cardSpy, 'hand', {});
            });
        });
    });
});
