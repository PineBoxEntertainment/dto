const Search = require('../../server/game/GameActions/Search');
const Reveal = require('../../server/game/GameActions/RevealTopCards');

describe('Search and reveal action lifecycle', function() {
    beforeEach(function() {
        this.player = jasmine.createSpyObj('player', ['shuffleDrawDeck', 'shuffleDiscardToDrawDeck', 'searchDrawDeck']);
        this.player.name = 'tester';
        this.card = {
            location: 'draw deck', controller: {equals: player => player === this.player}, attachments: [],
            getType: () => 'dude', hasKeyword: () => false, isUnique: () => false,
            isInLeaderPosse: () => false, isInOpposingPosse: () => false, isParticipating: () => false, isWanted: () => false
        };
        this.player.drawDeck = [this.card];
        this.player.searchDrawDeck.and.returnValue([this.card]);
        this.game = jasmine.createSpyObj('game', ['promptForSelect', 'queueSimpleStep', 'getArrayAsText', 'addMessage', 'getPlayers']);
        this.game.cardVisibility = jasmine.createSpyObj('visibility', ['addRule', 'removeRule']);
        this.game.getPlayers.and.returnValue([this.player]);
        this.context = {game: this.game, player: this.player, source: {title: 'source'}};
    });

    it('rejects searches with both an action and a handler', function() {
        expect(() => new Search({gameAction: {}, handler: () => true})).toThrow();
    });

    it('defers a single-card search handler and preserves the selected card and context', function() {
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

    it('removes search visibility and attaches the shuffle only when the queued cleanup runs', function() {
        const event = new Search({}).createEvent({context: this.context});
        event.executeHandler();
        expect(event.attachedEvents).toEqual([]);
        const rule = this.game.cardVisibility.addRule.calls.mostRecent().args[0];
        this.game.queueSimpleStep.calls.mostRecent().args[0]();
        expect(this.game.cardVisibility.removeRule).toHaveBeenCalledWith(rule);
        expect(event.attachedEvents[0].name).toBe('onDeckShuffled');
    });

    it('cleans up search visibility without shuffling when requested', function() {
        const event = new Search({doNotShuffleDeck: true}).createEvent({context: this.context});
        event.executeHandler();
        this.game.queueSimpleStep.calls.mostRecent().args[0]();
        expect(this.game.cardVisibility.removeRule).toHaveBeenCalled();
        expect(event.attachedEvents).toEqual([]);
    });

    it('passes temporary search targets to eligibility checks and clears them afterward', function() {
        const action = jasmine.createSpyObj('action', ['allow', 'createEvent']);
        action.allow.and.callFake(context => {
            expect(context.searchTarget).toEqual([this.card]);
            return false;
        });
        const condition = new Search({numToSelect: 1, gameAction: action}).createSearchCondition(this.player);
        expect(condition(this.card, this.context)).toBe(false);
        expect(this.context.searchTarget).toBeNull();
    });

    it('preserves string search locations used by discard-pile card scripts', function() {
        const search = new Search({location: 'discard pile'});
        expect(search.location).toBe('discard pile');
        expect(search.createRevealDrawDeckCards({choosingPlayer: this.player, searchedPlayer: this.player})(this.card, {})).toBe(true);
    });

    it('refills a short deck while retaining its original top card', function() {
        const second = {location: 'draw deck'};
        const third = {location: 'draw deck'};
        this.player.shuffleDiscardToDrawDeck.and.callFake(() => {
            this.player.drawDeck = [second, third];
        });
        const event = Reveal.createEvent({player: this.player, context: this.context, amount: 3});
        expect(event.topCards).toEqual([this.card, second, third]);
        expect(this.player.drawDeck).toEqual([this.card, second, third]);
    });

    it('removes the exact reveal rule after the reveal event executes', function() {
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
