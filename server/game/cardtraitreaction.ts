import TraitTriggeredAbility = require('./traittriggeredability.js');
import type { AbilityTriggerEvent, HandlerReplacingEvent, TraitReactionCard, ReactionPlayer, SelfReactionPlayer,
    TriggerGame, ReactionProperties } from './types/triggeredAbilities.js';

class CardTraitReaction<Card extends TraitReactionCard<Player> = TraitReactionCard,
    Player extends SelfReactionPlayer<Card, Player> = ReactionPlayer<Card>,
    Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = AbilityTriggerEvent,
    Game extends TriggerGame<Card, Player, Event> = TriggerGame<Card, Player, Event>, Name extends string = string>
    extends TraitTriggeredAbility<Card, Player, Event, Game, Name> {
    constructor(game: Game, card: Card, properties: ReactionProperties<Card, Player, Game, Event, Name>) {
        super(game, card, 'traitreaction', properties);
    }
}

export = CardTraitReaction;
