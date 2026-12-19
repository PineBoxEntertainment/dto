import type { AbilityPlayType } from './resolution.js';

export type EffectDuration = 'persistent' | 'custom' | 'untilEndOfPhase' | 'atEndOfPhase' | 'untilEndOfRound' | 'untilEndOfShootoutPhase' | 'untilEndOfShootoutRound';
export type EffectLocation = 'any' | 'outfit' | 'legend' | 'play area' | 'hand' | 'being played' | 'dead pile' | 'discard pile' | 'draw deck' | 'draw hand';
export type EffectPhase = import('./phases.js').PhaseIdentifier | '';
export interface EffectController { equals(other: unknown): boolean | null | undefined }
export interface EffectSource extends EffectTarget {
    controller: EffectController;
    facedown: boolean;
    location: string | undefined;
    uuid: string;
}
export interface EffectTarget {
    uuid?: string;
    getGameElementType(): 'card' | 'player' | 'game' | 'shootout';
    location?: string;
    controller?: EffectController;
    equals?(other: unknown): boolean | null | undefined;
    allowGameAction?(name: string, context: object): boolean;
}
export interface DurationEvent { name: string }
export type StoredDurationHandlers = Record<string, ((event: never, ...args: unknown[]) => unknown) | undefined>;
export type NamedDurationHandlers = {[Name in import('./gameEvents.js').GameEventName]?: (event: import('./gameEvents.js').GameEvent<Name>, ...args: unknown[]) => unknown};
export type DurationHandler = (event: DurationEvent, ...args: unknown[]) => unknown;
export interface EffectContext<Source extends EffectSource = EffectSource, Game = unknown> {
    game: Game;
    source: Source;
    player: Source['controller'];
    ability?: { playTypePlayed(): AbilityPlayType | undefined } | null;
    causedByPlayType?: AbilityPlayType;
    resolutionStage?: 'effect';
}
export interface EffectDefinition<Target extends EffectTarget = EffectTarget, Source extends EffectSource = EffectSource, Game = unknown> {
    targetType?: 'card' | 'player' | 'game' | 'shootout';
    gameAction?: string | ((target: Target, context: EffectContext<Source, Game>) => string);
    isStateDependent?: boolean;
    order?: number;
    title?: string;
    apply(target: Target, context: EffectContext<Source, Game>): unknown;
    unapply(target: Target, context: EffectContext<Source, Game>): unknown;
    reapply?(target: Target, context: EffectContext<Source, Game>): unknown;
}
export type NestedEffects<Target extends EffectTarget, Source extends EffectSource, Game> = EffectDefinition<Target, Source, Game> | NestedEffects<Target, Source, Game>[];
export interface EffectProperties<Target extends EffectTarget = EffectTarget, Source extends EffectSource = EffectSource, Game = unknown> {
    includeTownSquare?: boolean;
    match?: Target | Target[] | ((target: Target, context: EffectContext<Source, Game>) => unknown);
    duration: EffectDuration;
    until?: NamedDurationHandlers & StoredDurationHandlers;
    phase?: EffectPhase;
    condition?: (context: EffectContext<Source, Game>) => unknown;
    location?: EffectLocation;
    targetController?: 'current' | 'opponent' | 'any' | EffectController;
    targetLocation?: EffectLocation | EffectLocation[];
    effect: NestedEffects<Target, Source, Game>;
    ability?: EffectContext<Source, Game>['ability'];
    causedByPlayType?: AbilityPlayType;
    fromTrait?: boolean;
}

// Storage needs lifecycle operations, not the subtype-specific mutation callbacks.
export interface ManagedEffect {
    duration: EffectDuration;
    source: EffectSource;
    location: EffectLocation;
    phase?: EffectPhase;
    fromTrait: boolean;
    readonly order: number;
    isStateDependent: boolean | undefined;
    until: StoredDurationHandlers;
    isInActiveLocation(): boolean;
    hasEnded(): boolean;
    addTargets(targets: EffectTarget[]): void;
    clearInvalidTargets(): void;
    updateAppliedTargets(): void;
    updateAppliedTarget(target: EffectTarget): void;
    reapply(targets: EffectTarget[]): void;
    cancel(): void;
    setActive(active: boolean, targets: EffectTarget[]): void;
    gameAction: string | ((target: never, context: never) => string);
    match: EffectTarget | EffectTarget[] | ((target: never, context: never) => unknown);
    addAndApplyTarget(target: EffectTarget): void;
    effect: {title?: string};
    getSummary(): unknown;
    removeTarget(target: EffectTarget): void;
    hasTarget(target: EffectTarget): boolean;
    isAppliedTo(target: EffectTarget): boolean;
}
export interface EffectEngineGame extends EffectTarget {
    townsquare?: {locationCard: EffectTarget};
    allCards: (EffectTarget & { location: string | undefined; isDirty: boolean; clearDirty(): void })[];
    shootout?: EffectTarget | null;
    getPlayers(): (EffectTarget & { resetCheatinResInfo(): void })[];
    queueSimpleStep(handler: () => void): void;
    on<Event extends object>(name: string, handler: (event: Event) => unknown): unknown;
    removeListener<Event extends object>(name: string, handler: (event: Event) => unknown): unknown;
}

// Heterogeneous storage retains metadata but does not expose subtype callbacks for invocation.
export type StoredEffectProperties = Omit<EffectProperties<never, never, never>, 'match' | 'condition'> & {
    match?: EffectTarget | EffectTarget[] | ((target: never, context: never) => unknown);
    condition?: (context: never) => unknown;
};
