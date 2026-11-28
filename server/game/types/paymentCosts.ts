import type {PlayingType, ReducerCard} from './reducers.js';
import type {GhostRockPayment} from './ghostRock.js';
import type {CardCostResolution} from './cardCosts.js';

export interface PaidReducer {
    isExpired(): boolean;
    registerEvents(): void;
    markUnused(): void;
}
export interface PaymentCard extends ReducerCard {
    uuid: string;
    title?: string;
    location: string | undefined;
    controller: {moveCard(card: PaymentCard, location: string | undefined, options?: {raiseEvents: boolean}): unknown};
    resetAbilities(): void;
}
export interface PaymentPlayer {
    isCardInPlayableLocation(card: PaymentCard, playingType: PlayingType): boolean;
    canPlay(card: PaymentCard): boolean;
    getReducedCost(playingType: PlayingType, card: PaymentCard, context: PaymentContext): number;
    getCostReduction(playingType: PlayingType, card: PaymentCard, context: PaymentContext): number;
    getSpendableGhostRock(params: PaymentParameters): number;
    markUsedReducers(playingType: PlayingType, card: PaymentCard, context: PaymentContext): PaidReducer[];
    addCostReducer(reducer: PaidReducer): void;
    getOpponent(): unknown;
    pull(handler: (card: import('../drawcard.js'), value: import('../drawcard.js')['value'], suit: string) => unknown, keepCard: boolean): unknown;
}
export interface PaymentParameters {
    amount?: number;
    player?: PaymentPlayer;
    source?: PaymentCard;
    playingType?: PlayingType;
    context?: PaymentContext;
}
export interface PaymentGame {
    spendGhostRock(params: PaymentParameters & {amount: number | undefined; player: PaymentPlayer}, handler?: (payments: GhostRockPayment[]) => unknown): unknown;
    transferGhostRock(params: {from: unknown; to: unknown; amount: number | undefined}): unknown;
    addMessage(format: string, ...args: unknown[]): unknown;
    getAvailableKfDudes(context: PaymentContext, unbooted: boolean): {booted: boolean}[];
}
export interface PaymentContext {
    game: PaymentGame;
    player: PaymentPlayer;
    source: PaymentCard;
    costs: {ghostrock?: number; bootKfDude?: boolean};
    cardToUpgrade?: unknown;
    comboNumber?: number;
    originalLocation?: string;
    usedGRSources?: Record<string, GhostRockPayment[]>;
    usedReducers?: Record<string, PaidReducer[]>;
    grCost?: number;
    xValue?: number;
    kfDude?: {booted: boolean};
    pull?: {pulledCard: import('../drawcard.js'); pulledValue: import('../drawcard.js')['value']; pulledSuit: string};
}
export type CostAmount<Context> = number | ((context: Context) => number);
export interface PaymentCost<Context> {
    name?: string;
    canPay(context: Context): boolean;
    pay(context: Context): void;
    unpay?(context: Context): void;
    resolve?(context: Context, result?: CardCostResolution): CardCostResolution;
}
