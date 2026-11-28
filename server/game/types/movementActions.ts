import type { NonChoosingOpponent } from './prompts.js';
import type { ActionCard, ActionPlayer, ActionProperties, ActionContext, ActionOptions, BountyCollector, BountyCard, CardActionProperties } from './gameActions.js';
import type {ReducerPlayer} from './reducers.js';
import type { PlayingType } from './reducers.js';

export interface LeavingOpponent extends NonChoosingOpponent {modifyGhostRock(amount: number): unknown}
export type LeavingPlayer = import('../player.js');
export type LeavingCard = import('../drawcard.js');
export interface MovementOptions<Context = ActionContext> extends ActionOptions {
    markActionAsTaken?: boolean;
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
    targetParent?: import('../drawcard.js') | null;
    booted?: boolean;
    targetLocationUuid?: string;
    target?: string;
    force?: boolean;
    playingType?: PlayingType;
    context?: import('./core.js').EngineFrame;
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
export type MovementPlayer = import('../player.js');
export type MovementCard = import('../dudecard.js');
export interface LeavingProperties extends ActionProperties {card: LeavingCard; canPrevent?: boolean; originalLocation?: import('./gameActions.js').CardLocation}
export interface MovementProperties extends ActionProperties {card: MovementCard; options?: MovementOptions}
export interface MoveProperties extends MovementProperties {targetUuid: string}
export interface CallOutProperties extends ActionProperties {caller: MovementCard; callee: MovementCard; isCardEffect?: boolean; canReject?: boolean}
export interface PutIntoPlayPlayer extends ActionPlayer {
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
