import type { CardLocation } from './gameActions.js';
import type { MovementOptions, ActionShootout, PutIntoPlayOptions } from './movementActions.js';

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
    attachedEvents?: EventNode[];
    clearAttachedEvents?(): void;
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
    thenAttachEvent?(event: EventNode): void;
    toString(): string;
    isNull?(): boolean;
}

// Pilot payloads verified against the matching GameActions. Expand this map as
// actions and Game.raiseEvent are converted; do not pretend unknown identities
// already have the complete Player/Card/AbilityContext interfaces.
export interface EventPayloads<Card = unknown, Player = unknown, Context = unknown> {
    onCardBooted: { card: Card; context?: Context };
    onCardUnbooted: { card: Card };
    onCardLeftHand: { player: Player; card: Card };
    onCardAttached: { attachment: Card; target: Card };
    onCardsDrawn: { amount: number; cards: Card[]; player: Player; reason: string | undefined; source?: Card; target: CardLocation };
    onGhostRockGained: { player: Player; amount: number };
    onDeckShuffled: { player: Player };
    onCardBountyAdded: { card: Card; bounty: number; maxAmount: number; reason: 'default' | 'b&e' };
    onCardBountyRemoved: { card: Card; bounty: number | undefined };
    onCardAddedToHand: { card: Card };
    onEffectsCanceled: { canceledEvent: EventNode };
    onPlayerCasualtiesDecreased: { player: Player; amount: number; context?: Context };
    onPlayerCasualtiesIncreased: { player: Player; amount: number; context?: Context };
    onCardBountyMoved: { source: Card; target: Card; bounty: number };
    onCardGhostRockMoved: { source: Card; target: Card; ghostrock: number };
    onTokenPlaced: { card: Card; token: string; amount: number };
    onCardRemovedFromGame: { player: Player; card: Card; cardStateWhenRemoved?: unknown };
    onCardReturnedToHand: { card: Card; cardStateWhenReturned?: unknown };
    onChoose: object;
    __PLACEHOLDER_EVENT__: object;
    onCardAced: {card: Card; canPrevent: boolean; originalLocation: CardLocation | undefined; isCardEffect?: boolean; isCasualty?: boolean; fromPosse: boolean | null | undefined; context?: Context; isFromOpponent?: boolean; cardStateWhenAced?: unknown};
    onCardDiscarded: {card: Card; originalLocation: CardLocation | undefined; originalGameLocation: string; isCardEffect?: boolean; isCasualty?: boolean; isUpkeep?: boolean; isFromOpponent?: boolean; cardStateWhenDiscarded?: unknown};
    onCardCallOutFinished: {caller: Card; callee: Card; isCardEffect: boolean; canReject: boolean};
    onDudeMoved: {card: Card; target: string; options: MovementOptions<Context>};
    onDudeSentHome: {card: Card; options: MovementOptions<Context>; context?: Context};
    onDudeLeftPosse: {card: Card; shootout: import('../gamesteps/shootout.js'); context?: Context};
    _DO_NOT_USE_: {card: Card; leaderPosse: boolean | null | undefined; options: MovementOptions<Context>};
    onCardPutIntoPlay: {player: Player; card: Card; options: PutIntoPlayOptions};
    onCardsShuffledIntoDeck: {cards: Card[]};
    onLookAtDeck: {player: Player; lookingAt: Player; amount: number; topCards?: Card[]};
    onLookAtHand: {player: Player; opponent: Player};
    onCardsRevealed: {player: Player; topCards: Card[]; context: Context; selectedCards?: Card | Card[]};
    onTopCardsDiscarded: {player: Player; amount: number; topCards: Card[]};
    onDeckSearched: {player: Player; searchedPlayer: Player};
    onActionOnSearchedCard: {cards: Card | Card[] | null | undefined; context: Context};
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
