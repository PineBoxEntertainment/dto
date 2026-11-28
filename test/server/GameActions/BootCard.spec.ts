import {spiedCard, card} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture {
    props: Parameters<typeof BootCard.createEvent>[0];
    event: ReturnType<typeof BootCard.createEvent>;
    cardSpy: WithSpies<DrawCard, 'allowGameAction'>;
}
import BootCard = require('../../../server/game/GameActions/BootCard');

describe('BootCard', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.cardSpy = spiedCard(['allowGameAction']);
        this.cardSpy.booted = false;
        this.cardSpy.location = 'play area';
        this.props = { card: this.cardSpy };
    });

    describe('allow()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.cardSpy.allowGameAction.and.returnValue(true);
        });

        describe('when the card is in play area', function(this: Fixture) {
            it('returns true', function(this: Fixture) {
                expect(BootCard.allow(this.props)).toBe(true);
            });
        });

        describe('when the card is already booted', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.booted = true;
            });

            it('returns false', function(this: Fixture) {
                expect(BootCard.allow(this.props)).toBe(false);
            });
        });

        describe('when the card is not in a bootable area', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'dead pile';
            });

            it('returns false', function(this: Fixture) {
                expect(BootCard.allow(this.props)).toBe(false);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = BootCard.createEvent(this.props);
        });

        it('creates a onCardKneeled event', function(this: Fixture) {
            expect(this.event.name).toBe('onCardBooted');
            expect(this.event.card).toBe(this.cardSpy);
        });

        describe('the event handler', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.executeHandler();
            });

            it('kneels the card', function(this: Fixture) {
                expect(this.cardSpy.booted).toBe(true);
            });
        });
    });
});
