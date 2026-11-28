import SelectCardPrompt = require('../../server/game/gamesteps/selectcardprompt.js');
import PlayerPromptState = require('../../server/game/playerpromptstate.js');
import CardVisibility = require('../../server/game/cardvisibility.js');
import CardSelector = require('../../server/game/CardSelector.js');
import type { SelectableCard, SelectionContext } from '../../server/game/types/selectors.js';
import type { PromptCard, CardSelectionPlayer, CardSelectionGame } from '../../server/game/types/prompts.js';
import type { VisibilityPlayer, VisibilityGame } from '../../server/game/types/visibility.js';

interface Card extends SelectableCard, PromptCard {
    power: number;
    getShortSummary(): {uuid: string; title: string};
}
interface Player extends CardSelectionPlayer<Card>, VisibilityPlayer {
    id: string;
    getOpponent(): Player;
}
interface Game extends CardSelectionGame<Card, Player>, VisibilityGame<Player> {
    townsquare: {locationCard: Card};
    getPlayers(includeAutomaton?: boolean): Player[];
}
interface Context extends SelectionContext<Card> { game: Game; player: Player; round: number }
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
type State = ReturnType<PlayerPromptState<Card>['getState']>;
export type SummariesAreTyped = Assert<IsTyped<State['buttons'][number]['card']>>;
export type SummaryHasUuid = Assert<NonNullable<State['buttons'][number]['card']> extends {uuid: string} ? true : false>;
export type DisabledIsSerialized = Assert<State['buttons'][number]['disabled'] extends boolean | undefined ? true : false>;

export function verifyCardPromptLifecycle(game: Game, player: Player, context: Context): void {
    const prompt = new SelectCardPrompt<Card, Player, Context, Game, string>(game, player, {
        context, cardCondition: (card, ctx) => card.power >= ctx.round,
        onSelect: (actor, result) => actor.id !== '' && (Array.isArray(result) || result?.power !== undefined),
        onCardToggle: (actor, card) => {
            const id: string = actor.id; const power: number = card.power; void [id, power];
        },
        onMenuCommand: (_actor, arg) => arg.toUpperCase() === 'SKIP'
    });
    const selected: Card[] = prompt.selectedCards;
    const inferred = new SelectCardPrompt(game, player, {context, mustSelect: [game.allCards[0]],
        cardCondition: (card, ctx) => card.power >= ctx.round});
    const inferredContext: Context = inferred.context;
    prompt.onMenuCommand(player, 'skip');
    const noContext = new SelectCardPrompt<Card, Player, undefined, Game>(game, player, {
        cardCondition: (card, ctx) => {
            const absent: undefined = ctx; void absent; return card.power > 0;
        }
    });
    const selector = CardSelector.for<Card, undefined>({ cardCondition: card => card.power > 0 });
    selector.canTarget(game.allCards[0], undefined);
    const state = new PlayerPromptState<Card>();
    state.setPrompt({buttons: [{card: game.allCards[0], disabled: () => true}]});
    const serialized = state.getState().buttons[0];
    const uuid: string | undefined = serialized.card?.uuid;
    const disabled: boolean | undefined = serialized.disabled;
    const visibility = new CardVisibility<Card, Player, Game>(game);
    visibility.addRule((card, actor) => card.power > 0 && actor.id === player.id);
    const visible: boolean = visibility.isVisible(game.allCards[0], player);
    void [selected, inferredContext, noContext, uuid, disabled, visible];

    // @ts-expect-error A concrete context type requires a context in the properties.
    new SelectCardPrompt<Card, Player, Context, Game>(game, player, {});
    // @ts-expect-error Context-free predicates must not dereference undefined.
    new SelectCardPrompt<Card, Player, undefined, Game>(game, player, {cardCondition: (_card, ctx) => ctx.round > 0});
    // @ts-expect-error A concrete context retains its own fields in predicates.
    new SelectCardPrompt<Card, Player, Context, Game>(game, player, {context, cardCondition: (_card, ctx) => ctx.missing});
    // @ts-expect-error Card callbacks retain actual card fields.
    new SelectCardPrompt<Card, Player, Context, Game>(game, player, {context, onCardToggle: (_actor, card) => card.missing});
    // @ts-expect-error Mandatory selections contain cards, not players.
    new SelectCardPrompt<Card, Player, Context, Game>(game, player, {context, mustSelect: [player]});
    // @ts-expect-error Menu argument types remain correlated.
    prompt.onMenuCommand(player, 3);
    // @ts-expect-error Whole-game target enumeration requires a real context.
    selector.getEligibleTargets(undefined);
    // @ts-expect-error Serialized cards expose summaries, not engine methods.
    serialized.card?.getType();
    // @ts-expect-error Serialized disabled state cannot retain a callback.
    const callback: () => unknown = serialized.disabled;
    // @ts-expect-error Selection state accepts actual card identities.
    state.getCardSelectionState(player);
    // @ts-expect-error Visibility callbacks retain their viewer type.
    visibility.addRule((_card, actor) => actor.missing);
    void callback;
}
