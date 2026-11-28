import PromptedTriggeredAbility = require('./promptedtriggeredability.js');
import Spell = require('./spell.js');
import type {AbilityTriggerEvent, HandlerReplacingEvent, ReactionCard, SelfReactionPlayer, TriggerGame, ReactionContext, ReactionProperties, ReactionTitleProperties} from './types/triggeredAbilities.js';
import type {SpellCard, SpellPlayer, SpellProperties, SpellReactionPlayer} from './types/spells.js';
class SpellBeforeReaction<Card extends ReactionCard<Player> & SpellCard = ReactionCard & SpellCard,
    Player extends SelfReactionPlayer<Card, Player> & SpellPlayer<Card> = SpellReactionPlayer<Card>,
    Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = AbilityTriggerEvent,
    Game extends TriggerGame<Card, Player, Event> = TriggerGame<Card, Player, Event>, Name extends string = string>
    extends PromptedTriggeredAbility<Card, Player, Event, Game, Name> {
    spell: Spell<Card, Player, ReactionContext<Card, Player, Game, Event, Name>>;
    constructor(game: Game, card: Card, properties: ReactionProperties<Card, Player, Game, Event, Name> & ReactionTitleProperties<ReactionContext<Card, Player, Game, Event, Name>> & SpellProperties<ReactionContext<Card, Player, Game, Event, Name>>) {
        super(game, card, 'beforereaction', properties); this.spell = new Spell(this, properties);
    }
    meetsRequirements(context: ReactionContext<Card, Player, Game, Event, Name>) {
        if(super.meetsRequirements(context)) { return this.spell.canBeCasted(context.player); }
        return false;
    }
    executeHandler(context: ReactionContext<Card, Player, Game, Event, Name>) { this.spell.executeSpell(context, () => super.executeHandler(context)); }
}
export = SpellBeforeReaction;
