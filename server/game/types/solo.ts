import type DrawCard = require('../drawcard.js');
import type DudeCard = require('../dudecard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {CasualtyChoice} from './casualties.js';
import type {ActionOptions} from './gameActions.js';

export type Priority<Value> = (first: Value, second: Value) => number;
export interface SoloTargetContext {mark?: DrawCard | TownsquareCard}
export type PriorityController = '' | 'current' | 'opponent' | 'any';
export interface SoloConditionTables {
    orderByTargetPriorities(cards: DrawCard[], cardType: string | undefined, controller: PriorityController,
        actionType: 'leavingPlay' | 'chooseLeader' | 'joinPosse' | 'chooseMark', context?: SoloTargetContext): DrawCard[];
}
export interface SoloMove {dudeToMove: DudeCard; destination: DrawCard}
export interface JoinInfo {
    dude: DudeCard;
    canJoin: boolean;
    needToBoot?: boolean;
    hasJoinAbility?: boolean;
    hasShootoutResAbility?: boolean;
}
export interface CasualtyResolution extends CasualtyChoice {covered: number}
export interface SoloDiscardOptions extends ActionOptions {
    discardExactly?: boolean;
    forNightfall?: boolean;
    title?: string;
    activePromptTitle?: string;
    waitingPromptTitle?: string;
    condition?: (card: DrawCard) => unknown;
}
