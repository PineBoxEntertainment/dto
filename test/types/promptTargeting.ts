import AbilityTarget = require('../../server/game/AbilityTarget.js');
import AbilityChoosePlayerDefinition = require('../../server/game/AbilityChoosePlayerDefinition.js');
import MenuPrompt = require('../../server/game/gamesteps/menuprompt.js');
import PlayerOrderPrompt = require('../../server/game/gamesteps/playerorderprompt.js');
import ChoosePlayerPrompt = require('../../server/game/gamesteps/ChoosePlayerPrompt.js');
import type { SelectableCard } from '../../server/game/types/selectors.js';
import type { PromptCard, ChoosingPlayer, TargetContext, TargetingGame } from '../../server/game/types/prompts.js';

interface Card extends SelectableCard, PromptCard { code: string; stat: number }
interface Player extends ChoosingPlayer<Card> { id: string; getOpponent(): Player }
interface Context extends TargetContext<Card, Player> { source: Card; round: number }
type Game = TargetingGame<Card, Player>;
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
type Target = AbilityTarget<Card, Player, Context, 'victim'>;
export type TargetCardsRemainTyped = Assert<IsTyped<ReturnType<Target['resolve']>[number]['value']>>;
export type TargetNamesRemainCorrelated = Assert<ReturnType<Target['resolve']>[number]['name'] extends 'victim' ? true : false>;

export function verifyPromptTargeting(game: Game, player: Player, context: Context): void {
    const target = AbilityTarget.create<Card, Player, Context, 'victim'>('victim', {
        choosingPlayer: player => player.id === 'other',
        cardCondition: (card, ctx) => card.stat > ctx.round,
        messages: { selected: ctx => ctx.source.code }
    });
    const result = target.resolve(context)[0];
    const name: 'victim' = result.name;
    result.resolve(context.source);
    const chooser: Player = result.choosingPlayer;
    const definition = AbilityChoosePlayerDefinition.create<Card, Player, Context>({ chooseOpponent: (other, ctx) => other.id !== ctx.player.id });
    if(definition) {
        const chosen: Player[] = definition.eligibleChoices(context); void chosen;
    }
    const receiver = { count: 0, select(_player: Player, _arg: string) {
        return true;
    } };
    const prompt = new MenuPrompt(game, player, receiver, { activePrompt: { buttons: [{ method: 'select' }] } });
    prompt.onMenuCommand(player, 'command', 'select');
    const order = new PlayerOrderPrompt<Card, Player, Game>(game);
    const current: Player | null | undefined = order.currentPlayer;
    new ChoosePlayerPrompt<Card, Player, Game>(game, player, { onSelect: selected => selected.id });
    void [name, chooser, current];

    // @ts-expect-error Target rules reject unsupported choosing-player names.
    AbilityTarget.create<Card, Player, Context>('target', { choosingPlayer: 'unknown' });
    // @ts-expect-error Target callbacks retain card fields.
    AbilityTarget.create<Card, Player, Context>('target', { cardCondition: card => card.nonexistent });
    // @ts-expect-error Target message callbacks retain context fields.
    AbilityTarget.create<Card, Player, Context>('target', { messages: { selected: ctx => ctx.nonexistent } });
    // @ts-expect-error Target selections preserve card identity and shape.
    result.resolve(player);
    // @ts-expect-error Choosing-player filters retain player fields.
    AbilityChoosePlayerDefinition.create<Card, Player, Context>({ choosePlayer: other => other.nonexistent });
    // @ts-expect-error Menu buttons cannot name a nonexistent context method.
    new MenuPrompt(game, player, receiver, { activePrompt: { buttons: [{ method: 'missing' }] } });
    // @ts-expect-error Non-function context properties cannot be menu methods.
    new MenuPrompt(game, player, receiver, { activePrompt: { buttons: [{ method: 'count' }] } });
    // @ts-expect-error A completed player-order queue has no current player.
    void order.currentPlayer.name;
    // @ts-expect-error Direct player selections require a player name.
    new ChoosePlayerPrompt<Card, Player, Game>(game, player, { onSelect: () => true }).selectPlayer(player, 2);
}
