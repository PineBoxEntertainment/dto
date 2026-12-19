import CardAction = require('../../server/game/cardaction.js');
import PlayTypeAbility = require('../../server/game/playTypeAbility.js');
import CustomPlayAction = require('../../server/game/PlayActions/CustomPlayAction.js');
import type {SelectableCard} from '../../server/game/types/selectors.js';
import type {ActionCard, ActionPlayer, ActionGame} from '../../server/game/types/cardActions.js';

interface Physical extends ActionCard {kind: 'physical'; code: string; cost: number}
interface TownSquare extends SelectableCard {kind: 'townsquare'; title: string}
type Candidate = Physical | TownSquare;
interface Player extends Omit<ActionPlayer<Candidate>, 'getOpponent'> {id: string; getOpponent(): Player}
interface Game extends ActionGame<Candidate, Player> {round: number}

export function checkSources(game: Game, player: Player, source: Physical, town: TownSquare) {
    const action = new CardAction<Candidate, Player, Game, 'mark', Physical>(game, source, {
        title: 'Source remains physical',
        condition: context => context.source.cost > 0,
        handler: context => {
            const code: string = context.source.code;
            const round: number = context.game.round;
            const chosen: Candidate | Candidate[] | null | undefined = context.targets.getTarget('mark');
            if(chosen && !Array.isArray(chosen) && chosen.kind === 'physical') {
                const cost: number = chosen.cost; void cost;
            }
            return [code, round];
        },
        targets: {mark: {cardType: 'townsquare', cardCondition: card => card.kind === 'townsquare' || card.code === source.code}}
    });
    const context = action.createContext(player);
    const physical: Physical = context.source;
    action.activationContexts.push(context);
    new PlayTypeAbility<Candidate, Player, Game, 'mark', Physical>(game, source, {target: 'townsquare', handler: c => c.source.code});
    new CustomPlayAction<Candidate, Player, Game, 'mark', Physical>(game, source, {condition: c => c.source.cost > 0, handler: c => c.source.code});
    // @ts-expect-error A target-only Town Square cannot be the physical ability source.
    new CardAction<Candidate, Player, Game, 'mark', Physical>(game, town, {});
    // @ts-expect-error A target is narrowed independently of its physical source.
    new CardAction<Candidate, Player, Game, 'mark', Physical>(game, source, {target: {cardCondition: card => card.code === source.code}});
    // @ts-expect-error The physical source keeps its own fields.
    new CardAction<Candidate, Player, Game, 'mark', Physical>(game, source, {handler: c => c.source.missing});
    // Legacy custom play predicates may return a truthy value.
    new CustomPlayAction<Candidate, Player, Game, 'mark', Physical>(game, source, {condition: () => 3});
    void physical;
}
