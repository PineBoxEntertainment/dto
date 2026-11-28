import {spiedCard, card} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture {
    props: Parameters<typeof UnbootCard.createEvent>[0];
    event: ReturnType<typeof UnbootCard.createEvent>;
    cardSpy: WithSpies<DrawCard, 'allowGameAction'>;
}
import UnbootCard = require('../../../server/game/GameActions/UnbootCard');

describe('UnbootCard', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.cardSpy = spiedCard(['allowGameAction']);
        this.cardSpy.booted = true;
        this.cardSpy.location = 'play area';
        this.props = { card: this.cardSpy };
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
                expect(UnbootCard.allow(this.props)).toBe(true);
            });
        });

        describe('when the card is already unbooted', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.booted = false;
            });

            it('returns false', function(this: Fixture) {
                expect(UnbootCard.allow(this.props)).toBe(false);
            });
        });

        describe('when the card is not in a bootable area', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'dead pile';
            });

            it('returns false', function(this: Fixture) {
                expect(UnbootCard.allow(this.props)).toBe(false);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = UnbootCard.createEvent(this.props);
        });

        it('creates a onCardStood event', function(this: Fixture) {
            expect(this.event.name).toBe('onCardUnbooted');
            expect(this.event.card).toBe(this.cardSpy);
        });

        describe('the event handler', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.executeHandler();
            });

            it('unboots the card', function(this: Fixture) {
                expect(this.cardSpy.booted).toBe(false);
            });
        });
    });
});
