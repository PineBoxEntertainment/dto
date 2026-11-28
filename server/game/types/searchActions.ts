import type {VisibilityCard, VisibilityPlayer, VisibilityRule} from './visibility.js';
import type { SelectableCard, SelectorMode, CardMatchProperties } from './selectors.js';
import type { ChoosingPlayer, PromptSource, PromptButton, CardSelectionProperties } from './prompts.js';
import type { LeavingCard, LeavingPlayer, LeavingOpponent } from './movementActions.js';
import type { ActionProperties, ActionContext, CardLocation } from './gameActions.js';
import type { ActionContract } from './actionComposition.js';
import type { AbilityMessageSpec, AbilityMessageOutputter } from './abilities.js';
import type { EventNode } from './events.js';

export type SearchCard = LeavingCard & SelectableCard & {controller: SearchPlayer; owner: SearchPlayer};
export interface SearchPlayer extends LeavingPlayer, Omit<ChoosingPlayer<SearchCard>, 'getOpponent'> {
    name: string;
    getOpponent(): SearchPlayer | LeavingOpponent;
    equals(other: unknown): boolean | null | undefined;
    hand: SearchCard[];
    drawDeck: SearchCard[];
    drawDeckAction(amount: number, handler: (card: SearchCard) => unknown): SearchCard[];
    shuffleDiscardToDrawDeck(suppressEvents?: boolean): unknown;
    searchDrawDeck(amount: number): SearchCard[];
}
export interface SearchGame extends AbilityMessageOutputter {
    getPlayers(): SearchPlayer[];
    queueSimpleStep(handler: () => unknown): unknown;
    cardVisibility: {
        addRule(rule: VisibilityRule<VisibilityCard, VisibilityPlayer>): void;
        removeRule(rule: VisibilityRule<VisibilityCard, VisibilityPlayer>): void;
    };
    getArrayAsText(values: CardLocation | CardLocation[]): string;
    isCardVisible(card: SearchCard, player: SearchPlayer): boolean;
    promptForSelect(player: SearchPlayer, properties: CardSelectionProperties<SearchCard, SearchPlayer, undefined>): void;
    promptForSelect<Context extends SearchContext>(player: SearchPlayer, properties: CardSelectionProperties<SearchCard, SearchPlayer, Context>): void;
}
export interface SearchContext extends ActionContext {
    player: SearchPlayer;
    source?: PromptSource | null;
    game: SearchGame;
    searchTarget?: SearchCard | SearchCard[] | null;
}
export interface InspectionProperties extends ActionProperties {
    player: SearchPlayer;
    context: SearchContext;
}
export interface DeckInspectionProperties extends InspectionProperties {
    lookingAt: SearchPlayer;
    amount?: number;
    additionalButtons?: PromptButton<SearchCard>[];
    onMenuCommand?: (player: SearchPlayer, arg: unknown) => unknown;
}
export interface HandInspectionProperties extends InspectionProperties {
    opponent: SearchPlayer;
    title?: string;
    numToShow?: number;
    numToSelect?: number;
    condition?: (card: SearchCard) => boolean;
    onSelect?: (player: SearchPlayer, cards: SearchCard | SearchCard[] | undefined) => unknown;
    onCancel?: (player: SearchPlayer) => unknown;
}
export interface RevealProperties {
    activePromptTitle?: string;
    additionalButtons?: PromptButton<SearchCard>[];
    selectCondition?: (card: SearchCard) => boolean;
    numCards?: number;
    onSelect?: (player: SearchPlayer, cards: SearchCard | SearchCard[] | undefined) => unknown;
    onMenuCommand?: (player: SearchPlayer, arg: unknown) => unknown;
}
export interface RevealActionProperties extends InspectionProperties {amount?: number; properties?: RevealProperties}
export interface SearchProperties<Context extends SearchContext = SearchContext> {
    gameAction?: ActionContract<Context, EventNode>;
    location?: CardLocation | CardLocation[];
    match?: CardMatchProperties<SearchCard, Context>;
    message?: AbilityMessageSpec<Context>;
    cancelMessage?: AbilityMessageSpec<Context>;
    topCards?: number;
    numToSelect?: number;
    mode?: Exclude<SelectorMode, 'maxStat'>;
    doNotShuffleDeck?: boolean;
    player?: SearchPlayer;
    searchedPlayer?: (context: Context) => SearchPlayer;
    title?: string;
    handler?: (cards: SearchCard | SearchCard[] | null | undefined, context: Context) => unknown;
}
