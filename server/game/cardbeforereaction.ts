import type {SelectableCard} from './types/selectors.js';
import PromptedTriggeredAbility = require('./promptedtriggeredability.js');
import type {AbilityTriggerEvent, HandlerReplacingEvent, ReactionCard, ReactionPlayer, SelfReactionPlayer,
    TriggerGame, ReactionContext, ReactionProperties, ReactionTitleProperties} from './types/triggeredAbilities.js';
class CardBeforeReaction<Card extends SelectableCard = ReactionCard,
    Player extends SelfReactionPlayer<Card, Player> = ReactionPlayer<Card>,
    Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = AbilityTriggerEvent,
    Game extends TriggerGame<Card, Player, Event> = TriggerGame<Card, Player, Event>, Name extends string = string, Source extends Card & ReactionCard<Player> = Card & ReactionCard<Player>>
    extends PromptedTriggeredAbility<Card, Player, Event, Game, Name, Source> {
    constructor(game: Game, card: Source, properties: ReactionProperties<Card, Player, Game, Event, Name, Source> & ReactionTitleProperties<ReactionContext<Card, Player, Game, Event, Name, Source>>) {
        super(game, card, 'beforereaction', properties);
    }
}
export = CardBeforeReaction;
