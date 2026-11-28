import JobAction = require('./jobaction.js');
import Spell = require('./spell.js');
import type {JobCard, JobGame, JobProperties} from './types/jobs.js';
import type {SelfActionPlayer, CardActionContext, CardActionProperties} from './types/cardActions.js';
import type {SpellCard, SpellPlayer, SpellActionPlayer, SpellProperties} from './types/spells.js';

type Properties<Card extends JobCard<Player> & SpellCard, Player extends SelfActionPlayer<Card, Player> & SpellPlayer<Card>,
    Game extends JobGame<Card, Player>, Name extends string> = CardActionProperties<Card, Player, Game, Name> &
    Omit<SpellProperties<CardActionContext<Card, Player, Game, Name>>, 'onSuccess'> & {
        jobProperties: Omit<JobProperties<Card, Player, Game, Name>, 'onFail'> & {
            // The legacy merge shares a supplied job failure handler with the
            // spell pull. It must handle both call shapes if provided here.
            onFail?: JobProperties<Card, Player, Game, Name>['onFail'] & SpellProperties<CardActionContext<Card, Player, Game, Name>>['onFail'];
        };
    };
class SpellJobAction<Card extends JobCard<Player> & SpellCard = JobCard<unknown> & SpellCard,
    Player extends SelfActionPlayer<Card, Player> & SpellPlayer<Card> = SpellActionPlayer<Card>,
    Game extends JobGame<Card, Player> = JobGame<Card, Player>, Name extends string = string>
    extends JobAction<Card, Player, Game, Name> {
    spell: Spell<Card, Player, CardActionContext<Card, Player, Game, Name>>;
    constructor(game: Game, card: Card, properties: Properties<Card, Player, Game, Name>) {
        super(game, card, Object.assign(properties, properties.jobProperties));
        this.spell = new Spell(this, Object.assign(properties, {
            onSuccess: (context: CardActionContext<Card, Player, Game, Name>) => super.executeHandler(context)
        }));
    }
    meetsRequirements(context: CardActionContext<Card, Player, Game, Name>) {
        if(super.meetsRequirements(context)) { return this.spell.canBeCasted(context.player); }
        return false;
    }
    executeHandler(context: CardActionContext<Card, Player, Game, Name>) { this.spell.executeSpell(context); }
}
export = SpellJobAction;
