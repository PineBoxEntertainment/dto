import type Socket = require('../socket.js');
import type { Serialized } from '../types/protocol.js';
import type { UserDetails } from '../types/user.js';
import type { DeckData } from '../types/deck.js';
import type { GameCommandPayloads } from '../types/socket.js';

// Temporary, narrow integration surface for the unchecked engine. Its mutable
// classes and ability DSL are converted together in milestone 5. Data leaving
// this surface stays unknown until validated against the wire contracts.
export interface EngineParticipant {
    id: string;
    lobbyId?: string;
    name: string;
    left?: boolean;
    disconnected?: boolean;
    disconnectedAt?: Date;
    connectionSucceeded?: boolean;
    socket?: Socket;
    isSpectator(): boolean;
    getState?(activePlayer: EngineParticipant): unknown;
}
type EngineCommands = { [Command in Exclude<keyof GameCommandPayloads, 'leavegame'>]:
    (username: string, ...args: GameCommandPayloads[Command]) => unknown
};
export interface EngineGame extends EngineCommands {
    id: string;
    name: string;
    gameType?: string;
    started: boolean;
    startedAt?: Date;
    finishedAt?: Date;
    password?: string;
    playersAndSpectators: Record<string, EngineParticipant>;
    on(event: 'onTimeExpired', listener: () => void): unknown;
    getPlayers(): EngineParticipant[];
    getPlayersAndSpectators(): Record<string, EngineParticipant>;
    getState(activePlayerName?: string): unknown;
    getSummary(activePlayerName?: string, options?: { fullData: boolean }): unknown;
    getSaveState(): unknown;
    getPlainTextLog(): unknown;
    addMessage(message: string, ...args: unknown[]): void;
    addAlert(type: string, message: string): void;
    selectDeck(username: string, deck: Serialized<DeckData>): void;
    selectDeckForAutomaton(deck: Serialized<DeckData>): void;
    initialise(): void;
    continue(): void;
    isEmpty(): boolean;
    watch(id: string, user: Serialized<UserDetails>): unknown;
    reconnect(socket: Socket, username: string): void;
    failedConnect(username: string): void;
    disconnect(username: string): void;
    leave(username: string): void;
}
