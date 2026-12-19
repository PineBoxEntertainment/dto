import SpellAction = require('../../server/game/spellaction.js');
import SpellJobAction = require('../../server/game/spelljobaction.js');
import type {SpellActionPlayer} from '../../server/game/types/spells.js';
import type {JobCard, JobGame} from '../../server/game/types/jobs.js';
interface Card extends JobCard<Player> {code: string; title: string}
interface Player extends Omit<SpellActionPlayer<Card>, 'getOpponent'> {id: string; getOpponent(): Player}
interface Game extends JobGame<Card, Player> {round: number}
export function checkSpells(game: Game, player: Player, card: Card): void {
    const action = new SpellAction<Card, Player, Game>(game, card, {
        difficulty: context => context.game.round,
        onSuccess: context => context.caster?.code,
        onFail: context => context.player.id
    });
    const context = action.createContext(player);
    const eligible: import('../../server/game/dudecard.js') | boolean | undefined = action.meetsRequirements(context);
    action.spell.castSpell(context, value => value.source.code);
    new SpellJobAction<Card, Player, Game>(game, card, {jobProperties: {onSuccess: job => job.mark.code}});
    void eligible;
    // @ts-expect-error Spell success handlers are required.
    new SpellAction<Card, Player, Game>(game, card, {difficulty: 3});
    // @ts-expect-error Difficulty must return a number.
    new SpellAction<Card, Player, Game>(game, card, {difficulty: () => 'bad', onSuccess: () => true});
    // @ts-expect-error Success contexts preserve caster identity.
    new SpellAction<Card, Player, Game>(game, card, {onSuccess: value => value.caster?.id});
    // @ts-expect-error Spell pull contexts preserve the supplied source type.
    action.spell.castSpell(context, (wrong: {source: Player}) => wrong.source.id);
}
