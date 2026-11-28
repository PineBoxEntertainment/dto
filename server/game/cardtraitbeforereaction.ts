import type {SelectableCard} from './types/selectors.js';
import TraitTriggeredAbility = require('./traittriggeredability.js');
import type {AbilityTriggerEvent, HandlerReplacingEvent, TraitReactionCard, ReactionPlayer, SelfReactionPlayer,
    TriggerGame, ReactionContext, ReactionProperties, ReactionTitleProperties} from './types/triggeredAbilities.js';
class CardTraitBeforeReaction<Card extends SelectableCard = TraitReactionCard,
    Player extends SelfReactionPlayer<Card, Player> = ReactionPlayer<Card>,
    Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = AbilityTriggerEvent,
    Game extends TriggerGame<Card, Player, Event> = TriggerGame<Card, Player, Event>, Name extends string = string, Source extends Card & TraitReactionCard<Player> = Card & TraitReactionCard<Player>>
    extends TraitTriggeredAbility<Card, Player, Event, Game, Name, Source> {
    constructor(game: Game, card: Source, properties: ReactionProperties<Card, Player, Game, Event, Name, Source>) {
        super(game, card, 'traitbeforereaction', properties);
    }
}
export = CardTraitBeforeReaction;
