import type {CardData} from '../../types/cards.js';
import type {CardLocation} from './gameActions.js';
import type {SelectableCard, SelectionState, SelectorCardType, CardPredicate} from './selectors.js';
import type {PromptSource, PromptPlayer, UiPromptGame, MenuPromptProperties, CardSelectionProperties, SelectionVisibilityRule} from './prompts.js';

export type NamedCardData = CardData & {name?: string};
export interface CardNameProperties<Player, Data extends NamedCardData> {
    player: Player;
    source?: PromptSource | null;
    title?: string;
    match?: (data: Data) => boolean;
    onSelect(player: Player, name: string): unknown;
    onCancel?: () => unknown;
}
export interface CardNameGame<Player, Data> {
    cardData: Record<string, Data> | Data[];
    promptWithMenu(player: Player, context: object, properties: MenuPromptProperties): void;
    addAlert(type: string, message: string, ...args: unknown[]): unknown;
}
export interface ValueChoosingPlayer<Player> extends PromptPlayer {
    getOpponent(): Player | import('./prompts.js').NonChoosingOpponent;
}
export interface RematchGame<Player> extends UiPromptGame<Player> {
    rematch(): unknown;
    addAlert(type: string, message: string, ...args: unknown[]): unknown;
}
export interface DeckSearchContext<Card> extends SelectionState<Card> {
    selectedCards: Card[];
}
export interface DeckSearchingPlayer<Card> {
    searchDrawDeck(condition: (card: Card) => boolean | null | undefined): Card[];
    searchDrawDeck(count: number, condition?: (card: Card) => boolean | null | undefined): Card[];
    shuffleDrawDeck(): unknown;
}
export interface DeckSearchingGame<Card extends SelectableCard, Player> {
    cardVisibility: {
        addRule(rule: SelectionVisibilityRule<Card>): void;
        removeRule(rule: SelectionVisibilityRule<Card>): void;
    };
    promptForSelect<Context extends SelectionState<Card>>(player: Player, properties: CardSelectionProperties<Card, Player, Context>): void;
    queueSimpleStep(handler: () => unknown): void;
    addMessage(message: string, ...args: unknown[]): unknown;
}
export interface DeckSearchProperties<Card, Player> {
    numCards?: number;
    numToSelect?: number;
    activePromptTitle?: string;
    waitingPromptTitle?: string;
    source?: PromptSource | null;
    additionalLocations?: CardLocation[];
    cardCondition?: CardPredicate<Card, DeckSearchContext<Card>>;
    cardType?: SelectorCardType | SelectorCardType[];
    onSelect?: (player: Player, cards: Card | Card[] | undefined) => unknown;
    onCancel?: (player: Player, cards: undefined) => unknown;
}
