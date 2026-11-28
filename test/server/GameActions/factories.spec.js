const GameActions = require('../../../server/game/GameActions/index.js');

describe('Game action factory compatibility', function() {
    beforeEach(function() {
        this.card = {location: 'play area', booted: false,
            allowGameAction: () => true, modifyGhostRock: () => true};
        this.context = {game: {}, player: {}, source: this.card};
    });

    it('executes a framework action without an ability context', function() {
        const action = GameActions.bootCard({card: this.card});
        expect(action.allow()).toBe(true);
        action.createEvent().executeHandler();
        expect(this.card.booted).toBe(true);
    });

    it('evaluates properties again when the event is created', function() {
        const secondCard = Object.assign({}, this.card);
        const action = GameActions.bootCard(context => ({card: context.source}));
        expect(action.allow(this.context)).toBe(true);
        this.context.source = secondCard;
        const event = action.createEvent(this.context);
        expect(event.card).toBe(secondCard);
        event.executeHandler();
        expect(secondCard.booted).toBe(true);
        expect(this.card.booted).toBe(false);
    });

    it('retains an explicitly supplied context over the framework context', function() {
        const provided = {player: {name: 'provided'}};
        const event = GameActions.bootCard({card: this.card, context: provided}).createEvent(this.context);
        expect(event.context).toBe(provided);
    });

    it('passes the specific event to post-execution callbacks', function() {
        const handler = jasmine.createSpy('postHandler');
        const event = GameActions.bootCard({card: this.card}).thenExecute(handler).createEvent();
        event.executeHandler();
        event.executePostHandler();
        expect(handler).toHaveBeenCalledWith(event);
        expect(event.card).toBe(this.card);
    });

    it('rejects a newly constructed card without a pile location', function() {
        delete this.card.location;
        expect(GameActions.bootCard({card: this.card}).allow()).toBe(false);
    });
});
