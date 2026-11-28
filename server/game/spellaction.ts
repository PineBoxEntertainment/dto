import CardAction = require('./cardaction.js');
import Spell = require('./spell.js');
import type {ActionCard, SelfActionPlayer, ActionGame, CardActionContext, CardActionProperties} from './types/cardActions.js';
import type {SpellCard, SpellPlayer, SpellProperties, SpellActionPlayer} from './types/spells.js';
class SpellAction<Card extends ActionCard & SpellCard = ActionCard & SpellCard,
    Player extends SelfActionPlayer<Card, Player> & SpellPlayer<Card> = SpellActionPlayer<Card>,
    Game extends ActionGame<Card, Player> = ActionGame<Card, Player>, Name extends string = string>
    extends CardAction<Card, Player, Game, Name> {
    spell: Spell<Card, Player, CardActionContext<Card, Player, Game, Name>>;
    constructor(game: Game, card: Card, properties: CardActionProperties<Card, Player, Game, Name> & SpellProperties<CardActionContext<Card, Player, Game, Name>>) {
        super(game, card, properties); this.spell = new Spell(this, properties);
    }
    meetsRequirements(context: CardActionContext<Card, Player, Game, Name>) {
        if(super.meetsRequirements(context)) { return this.spell.canBeCasted(context.player); }
        return false;
    }
    executeHandler(context: CardActionContext<Card, Player, Game, Name>) { this.spell.executeSpell(context, () => super.executeHandler(context)); }
}
export = SpellAction;
