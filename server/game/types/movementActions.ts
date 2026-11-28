import type { ActionCard, ActionPlayer, ActionProperties, ActionContext, ActionOptions } from './gameActions.js';
import type { PlayingType } from './reducers.js';

export interface LeavingPlayer extends ActionPlayer {getOpponent(): LeavingPlayer | undefined}
export interface LeavingCard extends ActionCard {
    controller: LeavingPlayer;
    gamelocation: string;
    isParticipating(): boolean;
    collectBounty(player?: LeavingPlayer): unknown;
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
    leaderPlayer: MovementPlayer;
    shootoutLocation: {uuid: string};
    isJob(): boolean;
    isBreakinAndEnterin(card: MovementCard): boolean;
    addToPosse(card: MovementCard): unknown;
    removeFromPosse(card: MovementCard): unknown;
}
export interface MovementGame {
    shootout?: ActionShootout | null;
    startShootout(caller: MovementCard, callee: MovementCard): unknown;
    raiseEvent(name: 'onDudeJoiningPosse' | 'onDudeJoinedPosse', properties: {card: MovementCard; leaderPosse: boolean; options: MovementOptions}): unknown;
    takeControl(player: MovementPlayer, card: MovementCard, source: MovementCard): unknown;
}
export interface MovementPlayer extends LeavingPlayer {
    game: MovementGame;
    getOpponent(): MovementPlayer | undefined;
    equals(other: unknown): boolean;
    moveDude(card: MovementCard, target: string, options: MovementOptions): unknown;
    bootCard(card: MovementCard): unknown;
    canControl(card: MovementCard): boolean;
    canPutIntoPlay(card: MovementCard, options: PutIntoPlayOptions): boolean;
    putIntoPlay(card: MovementCard, options: PutIntoPlayOptions): unknown;
}
export interface MovementCard extends LeavingCard {
    owner: MovementPlayer;
    controller: MovementPlayer;
    game: MovementGame;
    acceptedCallout?: boolean;
    canBeCalledOut(): boolean;
    callOut(callee: MovementCard, canReject: boolean): unknown;
    canCallOutAdjacent(): boolean;
    isAdjacent(location: string): boolean;
    canJoinWithoutBooting(): boolean;
    requirementsToJoinPosse(allowBooted?: boolean): {canJoin: boolean; needToBoot: boolean};
    moveToShootoutLocation(options: MovementOptions): unknown;
    isAtHome(): boolean;
    sendHome(options: MovementOptions, context?: ActionContext): unknown;
}
export interface LeavingProperties extends ActionProperties {card: LeavingCard; canPrevent?: boolean}
export interface MovementProperties extends ActionProperties {card: MovementCard; options?: MovementOptions}
export interface MoveProperties extends MovementProperties {targetUuid: string}
export interface CallOutProperties extends ActionProperties {caller: MovementCard; callee: MovementCard; isCardEffect?: boolean; canReject?: boolean}
export interface PutIntoPlayProperties extends MovementProperties {player?: MovementPlayer; params?: PutIntoPlayOptions}
export interface ControlProperties extends MovementProperties {player: MovementPlayer; context: ActionContext & {game: MovementGame; source: MovementCard}}
