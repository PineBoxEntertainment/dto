import {spiedPlayer, player, card} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Player = require('../../../server/game/player.js');

interface Fixture {
    props: Parameters<typeof DrawCards.createEvent>[0];
    event: ReturnType<typeof DrawCards.createEvent>;
    playerSpy: WithSpies<Player, 'getNumCardsToDraw' | 'placeCardInPile' | 'shuffleDiscardToDrawDeck' | 'drawDeckAction'>;
    source: DrawCard;
}
import DrawCards = require('../../../server/game/GameActions/DrawCards');

describe('DrawCards', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.playerSpy = spiedPlayer(['getNumCardsToDraw', 'placeCardInPile', 'shuffleDiscardToDrawDeck', 'drawDeckAction']);
        this.playerSpy.getNumCardsToDraw.and.returnValue(2);
        this.playerSpy.drawDeck = [card(), card()];
        this.playerSpy.discardPile = [];
        this.source = card();
        this.props = { player: this.playerSpy, amount: 2 };
    });

    describe('allow()', function(this: Fixture) {
        describe('when the player can draw cards', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.playerSpy.getNumCardsToDraw.and.returnValue(1);
            });

            it('returns true', function(this: Fixture) {
                expect(DrawCards.allow(this.props)).toBe(true);
            });
        });

        describe('when the player cannot draw cards', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.playerSpy.getNumCardsToDraw.and.returnValue(0);
            });

            it('returns false', function(this: Fixture) {
                expect(DrawCards.allow(this.props)).toBe(false);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = DrawCards.createEvent(this.props);
        });

        describe('draw amount of cards available in draw deck', function(this: Fixture) {
            it('creates a onCardsDrawn event', function(this: Fixture) {
                expect(this.event.name).toBe('onCardsDrawn');
                expect(this.event.player).toBe(this.playerSpy);
                // Default the reason to "ability"
                expect(this.event.reason).toBe('ability');
                // Do not set the card list until the draw actually resolves
                expect(this.event.cards).toEqual([]);
                // Amount should be the actual amount drawn, not the amount passed in
                expect(this.event.amount).toBe(2);
            });

            it('passes through reason and source', function(this: Fixture) {
                this.props.reason = 'reason';
                this.props.source = this.source;
                this.event = DrawCards.createEvent(this.props);

                expect(this.event.reason).toBe('reason');
                expect(this.event.source).toBe(this.source);
            });
        });

        describe('draw amount of cards available in draw deck', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.playerSpy.getNumCardsToDraw.and.returnValue(1);
                this.playerSpy.shuffleDiscardToDrawDeck.and.callFake(function(this: Player) {
                    this.drawDeck = [card()];
                });
                this.playerSpy.drawDeck = [card()];
                this.playerSpy.discardPile = [card()];
                this.props = { player: this.playerSpy, amount: 2 };
                this.event = DrawCards.createEvent(this.props);
            });

            it('creates a onCardsDrawn event', function(this: Fixture) {
                expect(this.event.name).toBe('onCardsDrawn');
                expect(this.event.player).toBe(this.playerSpy);
                // Default the reason to "ability"
                expect(this.event.reason).toBe('ability');
                // Do not set the card list until the draw actually resolves
                expect(this.event.cards).toEqual([]);
                // Amount should be the actual amount drawn, not the amount passed in
                expect(this.event.amount).toBe(2);
            });

            it('passes through reason and source', function(this: Fixture) {
                this.props.reason = 'reason';
                this.props.source = this.source;
                this.event = DrawCards.createEvent(this.props);

                expect(this.event.reason).toBe('reason');
                expect(this.event.source).toBe(this.source);
            });
        });
    });
});
