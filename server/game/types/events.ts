export interface EventEmitter {
    emit(name: string, event: EventNode): unknown;
}
export interface EventParent { onChildCancelled(event: EventNode): void }
export type EventHandler<Event = EventNode> = (event: Event) => unknown;

// Shared behavior, rather than a catch-all index signature on mutable events.
// Only named leaf events have payloads. Atomic/simultaneous/null wrappers retain
// their distinct semantics and may not have a name or a primary child.
export interface EventNode {
    name?: string;
    params?: object;
    parent?: EventParent | null;
    parentEvent?: EventNode;
    card?: unknown;
    readonly resolved: boolean;
    readonly cancelled: boolean;
    emitTo(emitter: EventEmitter, suffix?: string): void;
    cancel(): void;
    replaceHandler?(handler: EventHandler): void;
    executeHandler(): void;
    executePostHandler(): void;
    getConcurrentEvents(): EventNode[];
    getPrimaryEvent(): EventNode | undefined;
    thenExecute(handler: EventHandler): this;
    toString(): string;
}

// Pilot payloads verified against the matching GameActions. Expand this map as
// actions and Game.raiseEvent are converted; do not pretend unknown identities
// already have the complete Player/Card/AbilityContext interfaces.
export interface EventPayloads<Card = unknown, Player = unknown, Context = unknown> {
    onCardBooted: { card: Card; context?: Context };
    onCardUnbooted: { card: Card };
    onCardLeftHand: { player: Player; card: Card };
    onCardAttached: { attachment: Card; target: Card };
    onCardsDrawn: { amount: number; cards: Card[]; player: Player; reason: string; source?: Card; target: string };
    onGhostRockGained: { player: Player; amount: number };
    onDeckShuffled: { player: Player };
}
export type KnownEventName = keyof EventPayloads;
export type TriggeredAbilityType = 'traitbeforereaction' | 'beforereaction' | 'traitreaction' | 'reaction';
export interface BeforeEventHandler {
    condition(event: EventNode): boolean;
    handler: EventHandler;
    useOnce?: boolean;
    toRemove?: boolean;
}
export interface EventWindowGame extends EventEmitter {
    beforeEventHandlers: Record<string, BeforeEventHandler[] | undefined>;
    openAbilityWindow(properties: { abilityType: TriggeredAbilityType; event: EventNode }): void;
    openReactionBeforeWindowForAttachedEvents(event: EventNode): void;
}
