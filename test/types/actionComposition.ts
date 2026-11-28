import AbilityAdapter = require('../../server/game/GameActions/AbilityAdapter.js');
import SimultaneousAction = require('../../server/game/GameActions/SimultaneousAction.js');
import Handler = require('../../server/game/GameActions/HandlerGameActionWrapper.js');
import Choose = require('../../server/game/GameActions/ChooseGameAction.js');
import Event = require('../../server/game/event.js');
import type { SelectableCard } from '../../server/game/types/selectors.js';
import type { ChoosingPlayer } from '../../server/game/types/prompts.js';
import type { ThenGame } from '../../server/game/types/actionComposition.js';

interface Card extends SelectableCard {influence: number}
interface Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> {getOpponent(): Player; id: string}
interface Game extends ThenGame<Card, Player> {round: number}
interface Context {game: Game; player: Player; source: Card; amount: number}
type Result = Event<{amount: number}> & {amount: number};
export function checkComposition(context: Context): void {
    const adapter = new AbilityAdapter<Card, Player, Game, Context, {amount: number}, Result>({
        allow: properties => properties.amount > 0,
        createEvent: properties => new Event('custom', {amount: properties.amount}).withPayload()
    }, context => ({amount: context.amount}));
    adapter.thenExecute(event => event.amount);
    adapter.then(_parent => ({handler: then => then.parentContext.amount + then.event.amount + then.source.influence}));
    const simultaneous = new SimultaneousAction<Card, Player, Game, Context>([adapter]);
    simultaneous.then({handler: then => then.game.round});
    const handler = new Handler<Context>({handler: context => context.source.influence});
    new Choose<Context>({One: context => context.amount, Two: context => context.game.round});
    handler.createEvent(context);
    // @ts-expect-error Handlers keep the declared context.
    handler.createEvent({amount: 3});
    // @ts-expect-error Chained events retain their payload type.
    adapter.thenExecute(event => event.missing);
}
