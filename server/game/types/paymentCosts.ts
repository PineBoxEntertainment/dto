import type {PlayingType, ReducerCard} from './reducers.js';
import type {GhostRockPayment} from './ghostRock.js';
import type {CardCostResolution} from './cardCosts.js';

import type {ManagedReducer} from './core.js';
export interface PaidReducer extends ManagedReducer {
    isExpired(): boolean;
    registerEvents(): void;
    markUnused(): void;
}
export type PaymentCard = import('../drawcard.js');
export type PaymentPlayer = import('../player.js');
export interface PaymentParameters {
    amount?: number;
    player?: PaymentPlayer;
    source?: PaymentCard;
    playingType?: PlayingType;
    context?: PaymentContext;
}
export interface PaymentGame {
    spendGhostRock(params: PaymentParameters & {amount: number; player: PaymentPlayer}, handler?: (payments: GhostRockPayment[]) => unknown): unknown;
    transferGhostRock(params: {from: PaymentPlayer; to: PaymentPlayer; amount: number}): unknown;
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
    originalLocation?: import('./gameActions.js').CardLocation;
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
