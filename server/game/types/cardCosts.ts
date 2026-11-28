import type { LeavingCard, LeavingPlayer } from './movementActions.js';
import type { SelectableCard, SelectionContext, SelectorProperties, CardPredicate } from './selectors.js';
import type { ChoosingPlayer, CardSelectionProperties, PromptSource, MenuPromptProperties } from './prompts.js';
import type { QueuedStep } from './pipeline.js';
import type { ThenGame } from './actionComposition.js';

export type PrimitiveCardCostName = 'ace' | 'boot' | 'bootLeader' | 'discardFromHand' | 'discardFromPlay' | 'discardToken' | 'lowerBounty' | 'placeInDeadPileFromHand' | 'putIntoPlay' | 'raiseBounty' | 'removeFromGame' | 'returnToHand' | 'reveal' | 'unboot';
export type CardCostName = PrimitiveCardCostName | `self${PrimitiveCardCostName}` | `parent${PrimitiveCardCostName}` | `specific${PrimitiveCardCostName}` | 'discardFromDeck';
export type CostCard = LeavingCard & SelectableCard & {
    controller: CostPlayer;
    owner: CostPlayer;
    parent?: CostCard | null;
    locationCard?: CostCard | null;
    tokens: Partial<Record<string, number>>;
    canBeAced(): boolean;
    isTotem(): boolean;
};
export interface CostPlayer extends LeavingPlayer, Omit<ChoosingPlayer<CostCard>, 'getOpponent'> {
    equals(other: unknown): boolean;
    getOpponent(): CostPlayer;
    drawDeck: CostCard[];
    aceCards(cards: CostCard[]): unknown;
    discardCards(cards: CostCard[]): unknown;
    canPutIntoPlay(card: CostCard): boolean;
    putIntoPlay(card: CostCard): unknown;
    returnCardToHand(card: CostCard): unknown;
}
export interface CostGame extends ThenGame<CostCard, CostPlayer> {
    promptForSelect<Context extends SelectionContext<CostCard>>(player: CostPlayer, properties: CardSelectionProperties<CostCard, CostPlayer, Context>): void;
}
export interface CardCostContext {
    game: CostGame;
    player: CostPlayer;
    source: CostCard;
    addCost(name: CardCostName, value: CostCard | CostCard[] | null | undefined): void;
    getCostValuesFor(name: CardCostName): CostCard[];
    saveCostCardsInfo(cards: CostCard[]): void;
}
export interface CardCostAction<Context extends CardCostContext = CardCostContext> {
    name: PrimitiveCardCostName;
    isEligible(card: CostCard, context: Context): boolean | null | undefined;
    pay(cards: CostCard[], context: Context): unknown;
    unpay?(cards: CostCard[], context: Context): unknown;
}
export interface CardCostResolution<Value = unknown> {resolved: boolean; value?: Value}
export type CardCostPromptProperties<Context> = SelectorProperties<CostCard, Context> & {
    activePromptTitle?: string;
    cardCondition: CardPredicate<CostCard, Context>;
};
export interface CostChoiceContext {
    game: {promptWithMenu(player: unknown, context: object, properties: MenuPromptProperties<unknown>): void};
    player: unknown;
    source?: PromptSource | null;
}
export interface XCostContext extends CostChoiceContext {
    game: CostChoiceContext['game'] & {queueStep(step: QueuedStep<unknown, unknown, unknown>): void};
    xValue?: number;
    grCost?: number;
}
export interface ResolvableCost<Context> {
    canPay(context: Context): unknown;
    resolve?(context: Context, result: CardCostResolution): CardCostResolution;
    pay(context: Context): unknown;
}
