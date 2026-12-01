import {spiedCard, spiedPlayer, card} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Player = require('../../../server/game/player.js');

interface Fixture {
    props: Parameters<typeof DiscardCard.createEvent>[0];
    event: ReturnType<typeof DiscardCard.createEvent>;
    cardSpy: WithSpies<DrawCard, 'allowGameAction' | 'createSnapshot'>;
    playerSpy: WithSpies<Player, 'moveCard'>;
    snapshot: DrawCard;
}
import DiscardCard = require('../../../server/game/GameActions/DiscardCard');

describe('DiscardCard', function(this: Fixture) {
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

        for(const location of ['draw deck', 'hand', 'play area', 'draw hand'] as const) {
            describe(`when the card is in ${location}`, function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardSpy.location = location;
                });

                it('returns true', function(this: Fixture) {
                    expect(DiscardCard.allow(this.props)).toBe(true);
                });
            });
        }

        describe('when the card is not in a discardable area', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'dead pile';
            });

            it('returns false', function(this: Fixture) {
                expect(DiscardCard.allow(this.props)).toBe(false);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = DiscardCard.createEvent(this.props);
        });

        it('creates a onCardDiscarded event', function(this: Fixture) {
            expect(this.event.name).toBe('onCardDiscarded');
            expect(this.event.card).toBe(this.cardSpy);
        });

        describe('the event handler', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.snapshot = card(this.playerSpy, {title: 'snapshot'});
                this.cardSpy.createSnapshot.and.returnValue(this.snapshot);
                this.event.executeHandler();
            });

            it('sets the card snapshot on the event', function(this: Fixture) {
                expect(this.event.cardStateWhenDiscarded).toBe(this.snapshot);
            });

            it('moves the card to discard', function(this: Fixture) {
                expect(this.playerSpy.moveCard).toHaveBeenCalledWith(this.cardSpy, 'discard pile');
            });
        });
    });
});
