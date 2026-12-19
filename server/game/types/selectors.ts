import type { CardType } from '../../types/cards.js';

// Capabilities used by matching/selection, not declarations of the whole engine.
export type MatchValue<Value> = Value | Value[] | undefined;
export interface MatchingController { equals(other: unknown): boolean | null | undefined }
export interface MatchableCard {
    getType(): string | undefined;
    booted?: boolean;
    location?: string;
    title?: string;
    facedown?: boolean;
    parent?: unknown;
    attachments?: unknown[];
    controller: MatchingController;
    game: { shootout?: unknown };
    hasKeyword(keyword: string): boolean;
    isUnique(): boolean;
    isInLeaderPosse?(): boolean | null | undefined;
    isInOpposingPosse?(): boolean | null | undefined;
    isParticipating(): boolean | null | undefined;
    isWanted(): boolean;
}
export interface MatchingContext { player?: unknown }
export type CardPredicate<Card, Context> = (card: Card, context: Context) => boolean | null | undefined;
export interface CardMatchProperties<Card extends MatchableCard, Context> {
    type?: MatchValue<string>;
    booted?: MatchValue<boolean>;
    location?: MatchValue<string>;
    title?: MatchValue<string>;
    keyword?: MatchValue<string>;
    allKeywords?: MatchValue<string>;
    unique?: MatchValue<boolean>;
    hasAttachments?: MatchValue<boolean>;
    inLeaderPosse?: MatchValue<boolean>;
    inOpposingPosse?: MatchValue<boolean>;
    participating?: MatchValue<boolean>;
    wanted?: MatchValue<boolean>;
    facedown?: MatchValue<boolean>;
    parent?: MatchValue<Card['parent']>;
    not?: MatchValue<CardMatchProperties<Card, Context>>;
    controller?: MatchValue<Card['controller'] | 'any' | 'current' | 'opponent'>;
    condition?: MatchValue<CardPredicate<Card, Context>>;
}
// Functions can carry the same controller metadata as property matchers.
export type CardCondition<Card extends MatchableCard, Context> = CardMatchProperties<Card, Context> |
    (CardPredicate<Card, Context> & { controller?: CardMatchProperties<Card, Context>['controller'] });
export type ActionNames = string | string[];
export interface ActionCombination {
    or?: ActionNames | ActionCombination | (string | ActionCombination)[];
    and?: ActionNames | ActionCombination | (string | ActionCombination)[];
}
export type SelectorGameAction<Card, Context> = ActionNames | ActionCombination |
    ((card: Card, context: Context) => ActionNames);
export interface SelectableCard extends MatchableCard {
    allowGameAction(action: ActionNames | ActionCombination, context: unknown): boolean;
}
export interface SelectionState<Card> extends MatchingContext {
    selectedCards?: Card[];
}
export interface SelectionContext<Card> extends SelectionState<Card> {
    game: {
        allCards: Card[];
        townsquare: { locationCard: Card | SelectableCard };
        getPlayers(): unknown[];
    };
}
export type SelectorMode = 'eachPlayer' | 'exactly' | 'maxStat' | 'single' | 'unlimited' | 'upTo';
export type SelectorCardType = CardType | 'townsquare' | 'location' | 'currentHome';
export interface SelectorOptions<Card extends SelectableCard, Context> {
    numCards?: number;
    cardCondition?: CardCondition<Card, Context>;
    cardType?: SelectorCardType | SelectorCardType[];
    gameAction?: SelectorGameAction<Card, Context>;
    isCardEffect?: boolean;
    multiSelect?: boolean;
    singleController?: boolean;
    optional?: boolean;
    revealTargets?: boolean;
}
export interface StatLimits<Card> { cardStat: (card: Card) => number; maxStat: () => number }
export type SelectorProperties<Card extends SelectableCard, Context> = SelectorOptions<Card, Context> & (
    { mode?: Exclude<SelectorMode, 'maxStat'>; cardStat?: never; maxStat?: never } |
    (StatLimits<Card> & { mode?: 'maxStat' })
);
export interface DefaultedSelectorProperties<Card extends SelectableCard, Context> {
    numCards: number;
    cardCondition: CardCondition<Card, Context>;
    cardType: string | string[];
    gameAction: SelectorGameAction<Card, Context>;
    isCardEffect: boolean;
    multiSelect: boolean;
    singleController: boolean;
    optional?: boolean;
    revealTargets: boolean;
    mode?: SelectorMode;
    cardStat?: (card: Card) => number;
    maxStat?: () => number;
}
