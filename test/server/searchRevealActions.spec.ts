import {spiedGame, spiedPlayer, card as cardFixture, player as playerFixture} from '../helpers/fixtures.js';
import {spyMethods, spyObject, type WithSpies} from '../helpers/spies.js';
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {SearchContext} from '../../server/game/types/searchActions.js';
interface Fixture {
    player: WithSpies<Player, 'shuffleDrawDeck' | 'shuffleDiscardToDrawDeck' | 'searchDrawDeck'>;
    card: DrawCard;
    game: WithSpies<Game, 'promptForSelect' | 'queueSimpleStep' | 'getArrayAsText' | 'addMessage' | 'getPlayers'> & {cardVisibility: WithSpies<Game['cardVisibility'], 'addRule' | 'removeRule'>
    };
    context: SearchContext;
}
import Search = require('../../server/game/GameActions/Search');
import Reveal = require('../../server/game/GameActions/RevealTopCards');

describe('Search and reveal action lifecycle', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.player = spiedPlayer(['shuffleDrawDeck', 'shuffleDiscardToDrawDeck', 'searchDrawDeck']);
        this.player.name = 'tester';
        this.card = cardFixture(this.player);
        this.card.location = 'draw deck';
        this.player.drawDeck = [this.card];
        this.player.searchDrawDeck.and.returnValue([this.card]);
        const game = spiedGame(['promptForSelect', 'queueSimpleStep', 'getArrayAsText', 'addMessage', 'getPlayers']);
        this.game = Object.assign(game, {cardVisibility: spyMethods(game.cardVisibility, ['addRule', 'removeRule'])});
        this.game.getPlayers.and.returnValue([this.player]);
        this.context = {game: this.game, player: this.player, source: {title: 'source'}};
    });

    it('rejects searches with both an action and a handler', function(this: Fixture) {
        expect(() => new Search({gameAction: spyObject('action', ['allow', 'createEvent']), handler: () => true})).toThrow();
    });

    it('defers a single-card search handler and preserves the selected card and context', function(this: Fixture) {
        const handler = jasmine.createSpy('handler');
        const action = new Search({numToSelect: 1, handler});
        const event = action.createEvent({context: this.context});
        event.executeHandler();
        const prompt = this.game.promptForSelect.calls.mostRecent().args[1];
        prompt.onSelect(this.player, [this.card]);
        expect(handler).not.toHaveBeenCalled();
        event.attachedEvents[0].executeHandler();
        expect(handler).toHaveBeenCalledWith(this.card, this.context);
        expect(this.context.searchTarget).toEqual([this.card]);
    });

    it('removes search visibility and attaches the shuffle only when the queued cleanup runs', function(this: Fixture) {
        const event = new Search({}).createEvent({context: this.context});
        event.executeHandler();
        expect(event.attachedEvents).toEqual([]);
        const rule = this.game.cardVisibility.addRule.calls.mostRecent().args[0];
        this.game.queueSimpleStep.calls.mostRecent().args[0]();
        expect(this.game.cardVisibility.removeRule).toHaveBeenCalledWith(rule);
        expect(event.attachedEvents[0].name).toBe('onDeckShuffled');
    });

    it('cleans up search visibility without shuffling when requested', function(this: Fixture) {
        const event = new Search({doNotShuffleDeck: true}).createEvent({context: this.context});
        event.executeHandler();
        this.game.queueSimpleStep.calls.mostRecent().args[0]();
        expect(this.game.cardVisibility.removeRule).toHaveBeenCalled();
        expect(event.attachedEvents).toEqual([]);
    });

    it('passes temporary search targets to eligibility checks and clears them afterward', function(this: Fixture) {
        const action = spyObject('action', ['allow', 'createEvent']);
        action.allow.and.callFake((context: SearchContext) => {
            expect(context.searchTarget).toEqual([this.card]);
            return false;
        });
        const condition = new Search({numToSelect: 1, gameAction: action}).createSearchCondition(this.player);
        expect(condition(this.card, this.context)).toBe(false);
        expect(this.context.searchTarget).toBeNull();
    });

    it('preserves string search locations used by discard-pile card scripts', function(this: Fixture) {
        const search = new Search({location: 'discard pile'});
        expect(search.location).toBe('discard pile');
        expect(search.createRevealDrawDeckCards({choosingPlayer: this.player, searchedPlayer: this.player})(this.card, playerFixture(this.game, 'Other'))).toBe(true);
    });

    it('refills a short deck while retaining its original top card', function(this: Fixture) {
        const second = cardFixture(this.player); second.location = 'draw deck';
        const third = cardFixture(this.player); third.location = 'draw deck';
        this.player.shuffleDiscardToDrawDeck.and.callFake(() => {
            this.player.drawDeck = [second, third];
        });
        const event = Reveal.createEvent({player: this.player, context: this.context, amount: 3});
        expect(event.topCards).toEqual([this.card, second, third]);
        expect(this.player.drawDeck).toEqual([this.card, second, third]);
    });

    it('removes the exact reveal rule after the reveal event executes', function(this: Fixture) {
        const onSelect = jasmine.createSpy('onSelect');
        const event = Reveal.createEvent({player: this.player, context: this.context, properties: {onSelect}});
        event.executeHandler();
        const rule = this.game.cardVisibility.addRule.calls.mostRecent().args[0];
        const prompt = this.game.promptForSelect.calls.mostRecent().args[1];
        expect(prompt.onSelect(this.player, [this.card])).toBe(true);
        expect(event.selectedCards).toEqual([this.card]);
        expect(onSelect).toHaveBeenCalledWith(this.player, [this.card]);
        event.executePostHandler();
        expect(this.game.cardVisibility.removeRule).toHaveBeenCalledWith(rule);
    });
});
