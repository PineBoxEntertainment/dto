import type { LeavingCard, LeavingPlayer } from './movementActions.js';
import type { SelectableCard, SelectionContext, SelectorProperties, CardPredicate } from './selectors.js';
import type { ChoosingPlayer, CardSelectionProperties, PromptSource, MenuPromptProperties } from './prompts.js';
import type { QueuedStep } from './pipeline.js';
import type { ThenGame } from './actionComposition.js';

export type PrimitiveCardCostName = 'ace' | 'boot' | 'bootLeader' | 'discardFromHand' | 'discardFromPlay' | 'discardToken' | 'lowerBounty' | 'placeInDeadPileFromHand' | 'putIntoPlay' | 'raiseBounty' | 'removeFromGame' | 'returnToHand' | 'reveal' | 'unboot';
export type CardCostName = PrimitiveCardCostName | `self${PrimitiveCardCostName}` | `parent${PrimitiveCardCostName}` | `specific${PrimitiveCardCostName}` | 'discardFromDeck';
export type CostCard = import('../drawcard.js');
export type CostPlayer = import('../player.js');
export type CostGame = import('../game.js');
export type EngineAbilityCosts = Record<CardCostName, CostCard | CostCard[] | null | undefined> & {
    ghostrock: number;
    bootKfDude: boolean;
};
export interface CardCostContext {
    game: CostGame;
    player: CostPlayer;
    source: CostCard;
    addCost(name: CardCostName, value: CostCard | CostCard[] | null | undefined): void;
    getCostValuesFor(name: CardCostName): (CostCard | null | undefined)[];
    saveCostCardsInfo(cards: CostCard[]): void;
}

export function getPaidCostCards(context: CardCostContext, name: CardCostName): CostCard[] {
    const cards = context.getCostValuesFor(name);
    if(!cards.every((card): card is CostCard => card != null)) {
        throw new TypeError(`Cannot pay an unresolved card cost: ${name}`);
    }
    return cards;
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
