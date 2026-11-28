import type { NonChoosingOpponent } from './prompts.js';
import type { ActionCard, ActionPlayer, ActionProperties, ActionContext, ActionOptions, BountyCollector, BountyCard, CardActionProperties } from './gameActions.js';
import type {ReducerPlayer} from './reducers.js';
import type { PlayingType } from './reducers.js';

export interface LeavingOpponent extends NonChoosingOpponent {modifyGhostRock(amount: number): unknown}
export interface LeavingPlayer extends ActionPlayer {getOpponent(): LeavingPlayer | LeavingOpponent | undefined}
export interface LeavingCard extends ActionCard {
    controller: LeavingPlayer;
    gamelocation: string;
    isParticipating(): boolean | null | undefined;
    collectBounty?(player?: BountyCollector): unknown;
}
export interface MovementOptions<Context = ActionContext> extends ActionOptions {
    moveType?: 'default' | 'toHome' | 'toPosse' | 'cardEffect' | 'shootout';
    needToBoot?: boolean | null;
    allowBooted?: boolean;
    reason?: string;
    toPosse?: boolean;
    moveToPosse?: boolean;
    isAfterJob?: boolean;
    fromPosse?: boolean;
    originalLocation?: string;
    doNotPutBounty?: boolean;
    context?: Context;
}
export interface PutIntoPlayOptions {
    targetLocationUuid?: string;
    target?: string;
    force?: boolean;
    playingType?: PlayingType;
    context?: object;
}
export interface ActionShootout {
    leaderPlayer: unknown;
    shootoutLocation: {uuid?: string};
    isJob(): boolean | undefined;
    isBreakinAndEnterin(card: MovementCard): boolean;
    addToPosse(card: MovementCard): unknown;
    removeFromPosse(card: MovementCard): unknown;
}
export interface MovementGame {
    shootout?: ActionShootout | null;
    startShootout(caller: MovementCard, callee: MovementCard): unknown;
    raiseEvent(name: 'onDudeJoiningPosse' | 'onDudeJoinedPosse', properties: {card: MovementCard; leaderPosse: boolean | null | undefined; options: MovementOptions}): unknown;
}
export interface MovementPlayer extends LeavingPlayer {
    game: MovementGame;
    getOpponent(): MovementPlayer | LeavingOpponent | undefined;
    equals(other: unknown): boolean | null | undefined;
    moveDude(card: MovementCard, target: string, options: MovementOptions): unknown;
    bootCard(card: MovementCard): unknown;
    canControl(card: MovementCard): boolean;
    canPutIntoPlay(card: MovementCard, options: PutIntoPlayOptions): boolean;
    putIntoPlay(card: MovementCard, options: PutIntoPlayOptions): unknown;
}
export interface MovementCard extends LeavingCard {
    bounty: number;
    increaseBounty: BountyCard['increaseBounty'];
    decreaseBounty: BountyCard['decreaseBounty'];
    owner: MovementPlayer;
    controller: MovementPlayer;
    game: MovementGame;
    acceptedCallout?: boolean;
    canBeCalledOut(): boolean;
    callOut(callee: MovementCard, canReject: boolean): unknown;
    canCallOutAdjacent(): boolean | null | undefined;
    isAdjacent(location: string): boolean | undefined;
    canJoinWithoutBooting(): boolean | null | undefined;
    requirementsToJoinPosse(allowBooted?: boolean): {canJoin: boolean; needToBoot?: boolean};
    moveToShootoutLocation(options: MovementOptions): unknown;
    isAtHome(): boolean;
    sendHome(options: MovementOptions, context?: ActionContext): unknown;
}
export interface LeavingProperties extends ActionProperties {card: LeavingCard; canPrevent?: boolean}
export interface MovementProperties extends ActionProperties {card: MovementCard; options?: MovementOptions}
export interface MoveProperties extends MovementProperties {targetUuid: string}
export interface CallOutProperties extends ActionProperties {caller: MovementCard; callee: MovementCard; isCardEffect?: boolean; canReject?: boolean}
export interface PutIntoPlayPlayer extends ActionPlayer, ReducerPlayer {
    canPutIntoPlay(card: ActionCard, options: PutIntoPlayOptions): boolean;
    putIntoPlay(card: ActionCard, options: PutIntoPlayOptions): unknown;
}
export interface PutIntoPlayProperties extends CardActionProperties {
    card: ActionCard & {controller: PutIntoPlayPlayer};
    player?: PutIntoPlayPlayer;
    params?: PutIntoPlayOptions;
}
export interface ControlPlayer extends LeavingPlayer {canControl(card: LeavingCard): boolean}
export interface ControlGame {takeControl(player: ControlPlayer, card: LeavingCard): unknown}
export interface ControlProperties extends LeavingProperties {player: ControlPlayer; context: ActionContext & {game: ControlGame}}
