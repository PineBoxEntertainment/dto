import JobAction = require('./jobaction.js');
import Spell = require('./spell.js');
import type {JobCandidate, JobCard, JobGame, JobProperties} from './types/jobs.js';
import type {SelfActionPlayer, CardActionContext, CardActionProperties} from './types/cardActions.js';
import type {SpellCard, SpellPlayer, SpellActionPlayer, SpellProperties} from './types/spells.js';

type SpellJobProperties<Card extends JobCandidate<Player> & SpellCard, Player extends SelfActionPlayer<Card, Player> & SpellPlayer<Card>,
    Game extends JobGame<Card, Player>, Name extends string, Source extends Card & JobCard<Player> = Card & JobCard<Player>> = CardActionProperties<Card, Player, Game, Name, Source> &
    Omit<SpellProperties<CardActionContext<Card, Player, Game, Name, Source>>, 'onSuccess'> & {
        jobProperties: Omit<JobProperties<Card, Player, Game, Name, Source>, 'onFail'> & {
            // The legacy merge shares a supplied job failure handler with the
            // spell pull. It must handle both call shapes if provided here.
            onFail?: JobProperties<Card, Player, Game, Name, Source>['onFail'] & SpellProperties<CardActionContext<Card, Player, Game, Name, Source>>['onFail'];
        };
    };
class SpellJobAction<Card extends JobCandidate<Player> & SpellCard = JobCard<unknown> & SpellCard,
    Player extends SelfActionPlayer<Card, Player> & SpellPlayer<Card> = SpellActionPlayer<Card>,
    Game extends JobGame<Card, Player> = JobGame<Card, Player>, Name extends string = string, Source extends Card & JobCard<Player> = Card & JobCard<Player>>
    extends JobAction<Card, Player, Game, Name, Source> {
    spell: Spell<Card, Player, CardActionContext<Card, Player, Game, Name, Source>>;
    constructor(game: Game, card: Source, properties: SpellJobProperties<Card, Player, Game, Name, Source>) {
        super(game, card, Object.assign(properties, properties.jobProperties));
        this.spell = new Spell(this, Object.assign(properties, {
            onSuccess: (context: CardActionContext<Card, Player, Game, Name, Source>) => super.executeHandler(context)
        }));
    }
    meetsRequirements(context: CardActionContext<Card, Player, Game, Name, Source>) {
        if(super.meetsRequirements(context)) {
            return this.spell.canBeCasted(context.player);
        }
        return false;
    }
    executeHandler(context: CardActionContext<Card, Player, Game, Name, Source>) {
        this.spell.executeSpell(context);
    }
}
declare namespace SpellJobAction {
    export type Properties<Card extends JobCandidate<Player> & SpellCard, Player extends SelfActionPlayer<Card, Player> & SpellPlayer<Card>, Game extends JobGame<Card, Player>, Name extends string, Source extends Card & JobCard<Player>> = SpellJobProperties<Card, Player, Game, Name, Source>;
}
export = SpellJobAction;
