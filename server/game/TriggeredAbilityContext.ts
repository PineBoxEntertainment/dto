import AbilityContext = require('./AbilityContext.js');
import type { AbilityContextProperties } from './types/abilities.js';
import type { AbilityTriggerEvent, HandlerReplacingEvent } from './types/triggeredAbilities.js';

class TriggeredAbilityContext<Game = unknown, Player = unknown, Source = unknown, Ability = unknown,
    Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = AbilityTriggerEvent,
    Costs extends object = Record<string, unknown>, Targets extends object = Record<string, unknown>>
    extends AbilityContext<Game, Player, Source, Ability, Costs, Targets> {
    event: Event;
    constructor(properties: AbilityContextProperties<Game, Player, Source, Ability> & {event: Event}) {
        super(properties);

        this.event = properties.event;
    }

    cancel() {
        this.event.cancel();
    }

    replaceHandler(handler: (event: Event) => unknown) {
        if(!this.event.replaceHandler) {
            throw new TypeError('This trigger event does not support replacing its handler');
        }
        this.event.replaceHandler(handler);
    }
}

export = TriggeredAbilityContext;
