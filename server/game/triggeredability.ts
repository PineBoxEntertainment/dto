import type {SelectableCard} from './types/selectors.js';
import BaseAbility = require('./baseability.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');
import LegacyCosts = require('./costs.js');
import HandlerGameActionWrapper = require('./GameActions/HandlerGameActionWrapper.js');
import TriggeredAbilityContext = require('./TriggeredAbilityContext.js');
import type { AbilityCost, AbilityGameAction } from './types/abilityDefinitions.js';
import type { TriggeredAbilityType } from './types/events.js';
import type { AbilityTriggerEvent, HandlerReplacingEvent, ReactionCard, ReactionPlayer, SelfReactionPlayer,
    TriggerGame, ReactionContext, ReactionProperties } from './types/triggeredAbilities.js';

// Restrict these unchecked factories to the capabilities this class consumes.
// Their implementations will be converted with costs and GameActions.
const Costs: {playAction<Context>(): AbilityCost<Context>[]} = LegacyCosts;

class TriggeredAbility<Card extends SelectableCard = ReactionCard,
    Player extends SelfReactionPlayer<Card, Player> = ReactionPlayer<Card>,
    Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = AbilityTriggerEvent,
    Game extends TriggerGame<Card, Player, Event> = TriggerGame<Card, Player, Event>, Name extends string = string, Source extends Card & ReactionCard<Player> = Card & ReactionCard<Player>>
    extends BaseAbility<Card, Player, ReactionContext<Card, Player, Game, Event, Name, Source>, Name> {
    game: Game;
    card: Source;
    when: Record<string, ((event: Event) => boolean) | undefined> | undefined;
    playerFunc: (player: Player) => boolean | null | undefined;
    eventType: TriggeredAbilityType;
    location: string[];
    declare events?: {name: string; handler: (event: Event) => void}[] | null;
    constructor(game: Game, card: Source, eventType: TriggeredAbilityType, properties: ReactionProperties<Card, Player, Game, Event, Name, Source>) {
        super(properties);

        this.game = game;
        this.card = card;
        this.when = properties.when;
        if(properties.grifter && !properties.when) {
            this.when = {
                onSetupFinished: () => this.card.controller.availableGrifterActions > 0
            };
        }
        this.playerFunc = properties.player || (player => this.card.controller.equals(player) || this.card.canUseControllerAbilities(player));
        this.eventType = eventType;
        this.location = this.buildLocation(card, properties.location);

        if(card.getType() === 'action' && !properties.ignoreActionCosts) {
            this.cost = this.cost.concat(Costs.playAction());
        }

        if(!this.gameAction) {
            if(card.getType() !== 'spell') {
                throw new Error('Reactions must have a `gameAction` or `handler` property.');
            } else {
                this.gameAction = new HandlerGameActionWrapper<ReactionContext<Card, Player, Game, Event, Name, Source>>({ handler: () => true });
            }
        }
    }

    isTriggeredAbility() {
        return true;
    }

    buildLocation(card: Source, location: string | string[] | undefined) {
        const DefaultLocationForType: Record<string, string | undefined> = {
            action: 'hand'
        };

        let defaultedLocation = location || (card.getType() === 'action' ? DefaultLocationForType.action : undefined) || ['play area'];

        if(!Array.isArray(defaultedLocation)) {
            return [defaultedLocation];
        }

        return defaultedLocation;
    }

    eventHandler(event: Event) {
        if(!this.isTriggeredByEvent(event)) {
            return;
        }

        this.game.registerAbility(this, event);
    }

    createContext(event: Event) {
        let players = this.game.getPlayers().filter(player => this.playerFunc(player));
        let contexts = players.map(player => 
            new TriggeredAbilityContext<Game, Player, Source, this, Event, Record<string, unknown>, Record<Name | 'target', Card>>({
                ability: this,
                event: event,
                game: this.game,
                source: this.card,
                player: player
            }));
        return contexts;
    }

    triggersFor(eventName: Event['name'] | 'onSetupFinished') {
        return !!this.requireWhen()[eventName];
    }

    isTriggeredByEvent(event: Event) {
        let listener = this.requireWhen()[event.name];

        if(!listener || event.cancelled) {
            return false;
        }

        return listener(event);
    }

    meetsRequirements(context: ReactionContext<Card, Player, Game, Event, Name, Source>): boolean | Card | undefined {
        if(!super.meetsRequirements(context)) {
            return false;
        }
        let isPlayableActionAbility = this.isPlayableActionAbility();

        if(this.isCardAbility() && !this.isTraitAbility() && context.player && !context.player.canTrigger(this)) {
            return false;
        }

        if(this.usage && this.usage.isUsed()) {
            return false;
        }

        if(this.card.isAnyBlank()) {
            return false;
        }

        if(!this.isTriggeredByEvent(context.event)) {
            return false;
        }

        if(isPlayableActionAbility && !this.isConditionCardInPlay() && !context.player.isCardInPlayableLocation(this.card, PlayingTypes.Play)) {
            return false;
        }

        if(!isPlayableActionAbility && !this.location.some(value => value === this.card.location)) {
            return false;
        }

        if(!this.canResolvePlayer(context) || !this.canPayCosts(context) || !this.canResolveTargets(context)) {
            return false;
        }

        return true;
    }

    isEventListeningLocation(location: string | undefined) {
        // Reactions for playable event cards need to listen for
        // game events in all open information locations plus while in hand.
        // The location property of the ability will prevent it from firing in
        // inappropriate locations when requirements are checked for the ability.
        if(this.isPlayableActionAbility()) {
            return ['hand', 'play area'].some(value => value === location);
        }

        return this.location.some(value => value === location);
    }

    isPlayableActionAbility() {
        return this.card.getType() === 'action' && this.location.includes('hand');
    }

    isConditionCardInPlay() {
        return this.card.location === 'play area' && this.card.hasKeyword('condition');
    }

    incrementLimit() {
        if(!this.location.some(value => value === this.card.location)) {
            return;
        }

        super.incrementLimit();
    }

    registerEvents() {
        if(this.events) {
            return;
        }

        var eventNames = Object.keys(this.requireWhen());

        this.events = [];
        for(let eventName of eventNames) {
            var event = {
                name: eventName + ':' + this.eventType,
                handler: (event: Event) => this.eventHandler(event)
            };
            this.game.on(event.name, event.handler);
            this.events.push(event);
        }

        if(this.usage) {
            this.usage.registerEvents(this.game);
        }
    }

    unregisterEvents() {
        if(this.events) {
            for(let event of this.events) {
                this.game.removeListener(event.name, event.handler);
            }
            if(this.usage) {
                this.usage.unregisterEvents(this.game);
            }
            this.events = null;
        }
    }
    requireWhen(): Record<string, ((event: Event) => boolean) | undefined> {
        if(!this.when) { throw new TypeError('A triggered ability requires trigger conditions'); }
        return this.when;
    }
}

export = TriggeredAbility;
