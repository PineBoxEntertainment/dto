import type { TimerSettings } from '../../types/user.js';

export type TimeLimitStart = 'whenSetupFinished' | 'whenFirstLowballRevealed';
export interface TimeLimitGame {
    useGameTimeLimit?: boolean;
    on(name: string, handler: () => void): unknown;
    once(name: string, handler: () => void): unknown;
    addAlert(type: string, message: string): unknown;
    timeExpired(): void;
}
export interface ReactableEvent {
    name?: string;
    cancelled: boolean;
    getConcurrentEvents(): ReactableEvent[];
    context?: {player: unknown};
    ability?: {playTypePlayed(): string | null | undefined};
}
export interface ReactionTimerPlayer<_Event> {
    noTimer?: boolean;
    hand: unknown[];
    timerSettings: TimerSettings;
    allCards?: {getType(): string | undefined; hasReactionFor(event: {name?: string; cancelled: boolean}, abilityType: string): boolean}[];
    isTimerEnabled(): boolean;
}
export interface WindowTitleCard {
    title: string;
    game: {findLocation(uuid: string): {locationCard: {title: string}} | null | undefined};
}
export interface WindowTitlePayloads {
    onAbilityResolutionStarted: {ability: {card: {title: string}}};
    onCardAbilityInitiated: {source: {title: string}};
    onCardEntersPlay: {card: {title: string}};
    onPhaseEnded: {phase: string};
    onPhaseStarted: {phase: string};
    onDudeJoinedPosse: {card: {title: string}};
    onDudeJoiningPosse: {card: {title: string}};
    onDudeMoved: {card: WindowTitleCard; target: string};
    onCardBountyAdded: {card: {title: string}};
    onDrawHandsRevealed: object;
    onTargetsChosen: {ability: {card: {title: string}}};
}
