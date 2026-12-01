import PlayingTypes = require('../Constants/PlayingTypes.js');

export type PlayingType = typeof PlayingTypes[keyof typeof PlayingTypes];
import type {PrintedNumber} from './physicalCards.js';
export interface ReducerCard { cost: PrintedNumber }
export interface ReducerGame {
    on(name: string, handler: () => void): unknown;
    removeListener(name: string, handler: () => void): unknown;
}
export interface ReducerPlayer {
    addCostReducer(reducer: object): void;
    removeCostReducer(reducer: object): void;
}
export interface ReducerProperties<Card extends ReducerCard, Context> {
    playingTypes?: PlayingType | PlayingType[];
    amount?: number | ((card: Card) => number) | null;
    minimum?: number;
    limit?: number;
    match?: (card: Card, context: Context | undefined) => unknown;
    isIncrease?: boolean;
}
