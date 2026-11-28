import {spiedPlayer, player, card} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Player = require('../../../server/game/player.js');

interface Fixture {
    props: Parameters<typeof DiscardTopCards.createEvent>[0];
    event: ReturnType<typeof DiscardTopCards.createEvent>;
    playerSpy: WithSpies<Player, 'drawDeckAction' | 'moveCard'>;
    deckSpy: DrawCard[];
}
import DiscardTopCards = require('../../../server/game/GameActions/DiscardTopCards');

describe('DiscardTopCards', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.playerSpy = spiedPlayer(['drawDeckAction', 'moveCard']);
        this.deckSpy = [];
        this.playerSpy.drawDeck = this.deckSpy;
        this.props = { player: this.playerSpy, amount: 0 };
    });

    describe('allow()', function(this: Fixture) {
        describe('when the deck is empty', function(this: Fixture) {
            it('returns false', function(this: Fixture) {
                this.deckSpy.length = 0;
                this.props.amount = 10;
                expect(DiscardTopCards.allow(this.props)).toBe(false);
            });
        });

        describe('when the amount is zero', function(this: Fixture) {
            it ('returns false', function(this: Fixture) {
                this.props.amount = 0;
                this.deckSpy.length = 52;
                expect(DiscardTopCards.allow(this.props)).toBe(false);
            });
        });

        describe('when there are sufficient cards', function(this: Fixture) {
            it('returns true', function(this: Fixture) {
                this.deckSpy.length = 52;
                this.props.amount = 5;
                expect(DiscardTopCards.allow(this.props)).toBe(true);
            });
        });

        describe('when there some cards but not enough', function(this: Fixture) {
            it('returns true', function(this: Fixture) {
                this.deckSpy.length = 5;
                this.props.amount = 10;
                expect(DiscardTopCards.allow(this.props)).toBe(true);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.props.amount = 3;
            this.event = DiscardTopCards.createEvent(this.props);
        });

        it('creates a DiscardTopCards event', function(this: Fixture) {
            expect(this.event.name).toBe('onTopCardsDiscarded');
            expect(this.event.amount).toBe(3);
        });

        describe('the event handler', function(this: Fixture) {
            it('draws the correct number of cards', function(this: Fixture) {
                // Isolate drawDeckAction while retaining valid card identities.
                this.playerSpy.drawDeckAction.and.returnValue([card(), card(), card()]);
                this.event.executeHandler();
                expect(this.playerSpy.drawDeckAction).toHaveBeenCalledWith(3, jasmine.any(Function));
                expect(this.event.topCards.length).toBe(3);
            });
        });
    });
});
