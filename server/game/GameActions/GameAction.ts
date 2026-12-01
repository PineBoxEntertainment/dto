import type { ActionProperties, ActionCard, ActionPlayer, ActionContext, GameActionName } from '../types/gameActions.js';
import type { EventPayloads, EventHandler, EventNode } from '../types/events.js';
import AtomicEvent = require('../AtomicEvent.js');
import Event = require('../event.js');

/**
 * A game action is anything that changes the state of the game, e.g. draw X
 * cards, ace this card, etc. This class acts as a base class for such
 * actions. Inheritors should override the `canChangeGameState` and
 * `createEvent` methods as necessary, and then export a singleton object
 * instead of the class itself.
 *
 * ```
 * module.exports = new PlaceCard();
 * ```
 */
class GameAction<Properties extends object = ActionProperties> {
    name: GameActionName | undefined;
    constructor(name?: GameActionName) {
        this.name = name;
    }

    /**
     * Returns whether the action would result in the game state changing and
     * thus be allowed to resolve.
     *
     * @param {*} props
     */
    allow(props: Properties & ActionProperties) {
        return this.canChangeGameState(props) && (!this.isImmune(props) || !!props.force);
    }

    /**
     * Returns whether the game is in a state that would allow the action to be
     * applied (e.g. a card must be standing in order to be kneeled). Inheritors
     * should override.
     *
     * @param {*} props
     */
    canChangeGameState(_props: Properties & ActionProperties): boolean | null | undefined {
        return true;
    }

    /**
     * Returns whether the target is immune to the action being applied.
     *
     * @param {*} props
     */
    isImmune(props: Properties & ActionProperties) {
        const { card, context, options } = props;
        return !!card && !card.allowGameAction(this.name, context, options);
    }

    /**
     * Creates an event object related to the triggering condition for the
     * action being applied. Inheritors must override.
     */
    createEvent(_props: Properties & ActionProperties): EventNode {
        throw new Error('abstract method `createEvent`');
    }

    event<Name extends keyof EventPayloads, Payload extends object>(name: Name,
        params: Payload & EventPayloads<ActionCard, ActionPlayer, ActionContext>[NoInfer<Name>],
        handler: EventHandler<Event<Payload & EventPayloads<ActionCard, ActionPlayer, ActionContext>[Name]> & Payload & EventPayloads<ActionCard, ActionPlayer, ActionContext>[Name]>) {
        return new Event(name, params, handler).withPayload();
    }

    atomic(...events: EventNode[]) {
        const event = new AtomicEvent();
        for(const childEvent of events) {
            event.addChildEvent(childEvent);
        }
        return event;
    }
}

export = GameAction;
