import PendingGame = require('../../server/pendinggame.js');
import type Lobby = require('../../server/lobby.js');
import type GameServer = require('../../server/gamenode/gameserver.js');
import type User = require('../../server/models/User.js');
import type Socket = require('../../server/socket.js');
import { formatDeckAsFullCards, validateDeck } from 'townsquare-deck-helper';
import { serialize } from '../../server/communication/serialize.js';
import type { GameSummaryDto } from '../../server/types/protocol.js';
import type { DeckData, DeckValidationStatus } from '../../server/types/deck.js';

// Compile-only checks. Do not call this function at runtime.
export function verifyOrchestrationContracts(lobby: Lobby, server: GameServer, socket: Socket, user: User) {
    const pending = new PendingGame(user, {name:'Typed', gameType:'casual'});
    const summary: GameSummaryDto = serialize(pending.getSummary());
    const deck: DeckData = formatDeckAsFullCards({name:'Deck', outfit:{code:'01001'}, drawCards:[]}, {cards:{}});
    const status: DeckValidationStatus = validateDeck(deck, {packs:[], restrictedLists:[], includeExtendedStatus:false});
    // @ts-expect-error New game details require a name.
    new PendingGame(user, {gameType:'casual'});
    // @ts-expect-error Deck helper inputs must not become any through a declaration.
    formatDeckAsFullCards(42, {cards:{}});
    // @ts-expect-error Deck validation returns a structured status, not a string.
    const invalidStatus: string = validateDeck(deck, {packs:[], restrictedLists:[], includeExtendedStatus:false});
    // @ts-expect-error Pending-game chat arguments have a defined shape.
    pending.chat(user.username, 42);
    // @ts-expect-error Local dates cannot be assigned directly to a serialized game summary.
    const local: GameSummaryDto = pending.getSummary();
    // @ts-expect-error Socket callbacks require an authenticated user.
    lobby.onStartGame(socket, pending.id);
    if(socket.isAuthenticated()) {
        server.onGameMessage(socket, 'chat', 'Hello');
        // @ts-expect-error Arbitrary engine methods cannot be dispatched.
        server.onGameMessage(socket, 'initialise');
        // @ts-expect-error Command arguments remain correlated with the command.
        server.onGameMessage(socket, 'changeStat', 'ghostrock', '1');
    }
    void [summary, status, invalidStatus, local];
}
