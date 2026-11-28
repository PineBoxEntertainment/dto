import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type {EventNode, TriggeredAbilityType} from '../types/events.js';
import type {AbilityTriggerEvent} from '../types/triggeredAbilities.js';
import type {WindowProperties, WindowChoice, WindowAbility, WindowContext} from '../types/abilityWindows.js';
function isNamedEvent(event: EventNode): event is EventNode & AbilityTriggerEvent {
    return typeof event.name === 'string';
}
import uuid = require('uuid');

import BaseStep = require('./basestep.js');
import Event = require('../event.js');

class BaseAbilityWindow extends BaseStep<Game, Player, DrawCard> {
    abilityChoices: WindowChoice[];
    event: EventNode;
    aggregateEvents: (Event<{events: EventNode[]}> & {events: EventNode[]})[];
    abilityType: TriggeredAbilityType;
    resolvedAbilities: {ability: WindowAbility; event: AbilityTriggerEvent}[];

    constructor(game: Game, properties: WindowProperties) {
        super(game);
        this.abilityChoices = [];
        this.event = properties.event;
        this.aggregateEvents = this.createAggregateEvents();
        this.abilityType = properties.abilityType;
        this.resolvedAbilities = [];
    }

    canTriggerAbility(ability: WindowAbility) {
        return (
            ability.eventType === this.abilityType &&
            (
                this.event.getConcurrentEvents().some(event => isNamedEvent(event) && ability.isTriggeredByEvent(event)) ||
                this.aggregateEvents.some(event => ability.isTriggeredByEvent(event))
            )
        );
    }

    gatherChoices() {
        this.abilityChoices = [];
        this.event.emitTo(this.game, this.abilityType);
        for(const event of this.aggregateEvents) {
            event.emitTo(this.game, this.abilityType);
        }
    }

    createAggregateEvents() {
        const needsAggregate = ['onCardDiscarded', 'onCardAced'];

        const aggregates = new Map<string, EventNode[]>();
        const concurrentEvents = this.event.getConcurrentEvents().filter(event => event.name !== undefined && needsAggregate.includes(event.name));
        for(const event of concurrentEvents) {
            const eventsByName = aggregates.get(event.name || '') || [];
            eventsByName.push(event);
            aggregates.set(event.name || '', eventsByName);
        }

        const aggregateEvents: (Event<{events: EventNode[]}> & {events: EventNode[]})[] = [];
        for(const [eventName, events] of aggregates) {
            aggregateEvents.push(new Event(`${eventName}:aggregate`, { events }).withPayload());
        }

        return aggregateEvents;
    }

    registerAbility(ability: WindowAbility, event: AbilityTriggerEvent) {
        if(this.hasResolvedAbility(ability, event)) {
            return;
        }

        const contexts = ability.createContext(event);

        const resolvedContexts = contexts.filter(context => ability.canResolve(context));
        if(!resolvedContexts || resolvedContexts.length === 0) {
            return;
        }

        resolvedContexts.forEach(context =>
            this.abilityChoices.push({
                id: uuid.v1(),
                player: context.player,
                ability: ability,
                card: ability.card,
                context: context
            }));
    }

    hasResolvedAbility(ability: WindowAbility, event: AbilityTriggerEvent) {
        return this.resolvedAbilities.some(resolved => resolved.ability === ability && resolved.event === event);
    }

    resolveAbility(ability: WindowAbility, context: WindowContext) {
        this.game.resolveAbility(ability, context);
        this.markAbilityAsResolved(ability, context.event);
    }

    markAbilityAsResolved(ability: WindowAbility, event: AbilityTriggerEvent) {
        this.resolvedAbilities.push({ ability: ability, event: event });
    }

    clearAbilityResolution(ability: WindowAbility) {
        this.resolvedAbilities = this.resolvedAbilities.filter(resolvedAbility => resolvedAbility.ability !== ability);
    }

    hasAttachedEvents() {
        if(this.event.cancelled) {
            return false;
        }

        return this.event.getConcurrentEvents().some(event => (event.attachedEvents?.length || 0) !== 0);
    }

    openWindowForAttachedEvents() {
        if(this.event.cancelled) {
            return;
        }

        this.game.openReactionBeforeWindowForAttachedEvents(this.event);
    }
}

export = BaseAbilityWindow;
