import PromptedTriggeredAbility = require('./promptedtriggeredability.js');
import type {AbilityTriggerEvent, HandlerReplacingEvent, ReactionCard, ReactionPlayer, SelfReactionPlayer,
    TriggerGame, ReactionContext, ReactionProperties, ReactionTitleProperties} from './types/triggeredAbilities.js';
class CardBeforeReaction<Card extends ReactionCard<Player> = ReactionCard,
    Player extends SelfReactionPlayer<Card, Player> = ReactionPlayer<Card>,
    Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = AbilityTriggerEvent,
    Game extends TriggerGame<Card, Player, Event> = TriggerGame<Card, Player, Event>, Name extends string = string>
    extends PromptedTriggeredAbility<Card, Player, Event, Game, Name> {
    constructor(game: Game, card: Card, properties: ReactionProperties<Card, Player, Game, Event, Name> & ReactionTitleProperties<ReactionContext<Card, Player, Game, Event, Name>>) {
        super(game, card, 'beforereaction', properties);
    }
}
export = CardBeforeReaction;
