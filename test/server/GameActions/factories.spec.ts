import {type WithSpies} from '../../helpers/spies.js';

import {spiedCard, game, player, card} from '../../helpers/fixtures.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Player = require('../../../server/game/player.js');
import type Game = require('../../../server/game/game.js');
interface Fixture {
    card: WithSpies<DrawCard, 'allowGameAction' | 'modifyGhostRock'>;
    context: {game: Game;
    player: Player;
    source: DrawCard
}; }
import GameActions = require('../../../server/game/GameActions/index.js');

describe('Game action factory compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.card = spiedCard(['allowGameAction', 'modifyGhostRock']);
        this.card.location = 'play area';
        this.card.booted = false;
        this.card.allowGameAction.and.returnValue(true);
        this.card.modifyGhostRock.and.returnValue(true);
        this.context = {game: this.card.game, player: this.card.controller, source: this.card};
    });

    it('executes a framework action without an ability context', function(this: Fixture) {
        const action = GameActions.bootCard({card: this.card});
        expect(action.allow(undefined)).toBe(true);
        action.createEvent(undefined).executeHandler();
        expect(this.card.booted).toBe(true);
    });

    it('evaluates properties again when the event is created', function(this: Fixture) {
        const secondCard = spiedCard(['allowGameAction']);
        secondCard.location = 'play area';
        secondCard.booted = false;
        secondCard.allowGameAction.and.returnValue(true);
        const action = GameActions.bootCard((context: Fixture['context']) => ({card: context.source}));
        expect(action.allow(this.context)).toBe(true);
        this.context.source = secondCard;
        const event = action.createEvent(this.context);
        expect(event.card).toBe(secondCard);
        event.executeHandler();
        expect(secondCard.booted).toBe(true);
        expect(this.card.booted).toBe(false);
    });

    it('retains an explicitly supplied context over the framework context', function(this: Fixture) {
        const provided = {player: {name: 'provided'}};
        const event = GameActions.bootCard({card: this.card, context: provided}).createEvent(this.context);
        expect(event.context).toBe(provided);
    });

    it('passes the specific event to post-execution callbacks', function(this: Fixture) {
        const handler = jasmine.createSpy('postHandler');
        const event = GameActions.bootCard({card: this.card}).thenExecute(handler).createEvent(undefined);
        event.executeHandler();
        event.executePostHandler();
        expect(handler).toHaveBeenCalledWith(event);
        expect(event.card).toBe(this.card);
    });

    it('rejects a newly constructed card without a pile location', function(this: Fixture) {
        this.card.location = undefined;
        expect(GameActions.bootCard({card: this.card}).allow(undefined)).toBe(false);
    });
});
