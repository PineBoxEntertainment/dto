import type { Socket as IoSocket, Server as IoServer } from 'socket.io';
import type { IncomingMessage } from 'node:http';
import type { UserData, UserSummary, DatabaseId } from './user.js';
import type { GameNodeStatus, GameSummaryDto } from './protocol.js';
import type { LobbyMessageData, MotdMessageData, MotdWrite } from './services.js';

export interface NewGameRequest {
    name: string;
    eventId: string;
    restrictedListId?: string;
    spectators?: boolean;
    showHand?: boolean;
    gameType?: string;
    password?: string;
    quickJoin?: boolean;
    useGameTimeLimit?: boolean;
    // The existing client sends the time-limit input as a string after editing.
    gameTimeLimit?: number | string;
}
export interface CardMenuItem {
    command?: string;
    method?: string;
    arg?: unknown;
    triggeringPlayer?: string;
}
export interface GameCommandPayloads {
    leavegame: [];
    concede: [];
    cardClicked: [cardId: string];
    outfitCardClicked: [];
    showDrawDeck: [visible?: boolean | null];
    chat: [message: string];
    discardFromDrawHand: [discardType: string];
    clearDrawHandSelection: [];
    shuffleDeck: [];
    drop: [cardId: string, target: string, gameLocation?: string | null, targetPlayerName?: string | null];
    // Prompt arguments have heterogeneous engine-defined shapes until milestone 5.
    menuButton: [arg: unknown, method?: string | null, promptId?: string | null];
    menuItemClick: [cardId: string, menuItem: CardMenuItem];
    toggleTimerSetting: [setting: 'actions' | 'abilities' | 'shootoutAbilities', value: boolean] | [setting: 'windowTimer', value: number];
    togglePauseTimer: [];
    changeStat: [stat: string, value: number, forAutomaton?: boolean | null];
}
export type GameCommandArguments = { [Command in keyof GameCommandPayloads]:
    [command: Command, ...args: GameCommandPayloads[Command]]
}[keyof GameCommandPayloads];

export interface ClientToServerEvents {
    authenticate: (token: string) => void;
    lobbychat: (message: string) => void;
    newgame: (details: NewGameRequest) => void;
    // JSON-encoded Socket.IO arrays turn optional undefined slots into null.
    joingame: (gameId: string, password?: string | null) => void;
    watchgame: (gameId: string, password?: string | null) => void;
    leavegame: () => void;
    startgame: (gameId: string) => void;
    chat: (message: string) => void;
    selectdeck: (gameId: string, deckId: string, forSolo?: boolean | null) => void;
    connectfailed: () => void;
    removegame: (gameId: string) => void;
    clearsessions: (username: string) => void;
    getnodestatus: () => void;
    togglenode: (node: string) => void;
    restartnode: (node: string) => void;
    motd: (motd?: MotdWrite | null) => void;
    game: (...args: GameCommandArguments) => void;
}
export interface ServerToClientEvents {
    authfailed: () => void;
    banner: (notice: string) => void;
    users: (users: UserSummary[]) => void;
    newuser: (user: UserSummary) => void;
    userleft: (user: UserSummary) => void;
    games: (games: GameSummaryDto[]) => void;
    newgame: (games: GameSummaryDto[]) => void;
    updategame: (games: GameSummaryDto[]) => void;
    removegame: (games: GameSummaryDto[]) => void;
    lobbymessages: (messages: LobbyMessageData[]) => void;
    lobbychat: (message: LobbyMessageData) => void;
    removemessage: (id: DatabaseId) => void;
    motd: (message?: MotdWrite | MotdMessageData) => void;
    passworderror: (message: string) => void;
    nochat: () => void;
    nodestatus: (nodes: GameNodeStatus[]) => void;
    handoff: (details: { address: string; port: number | string; protocol: 'http' | 'https'; name: string; authToken: string; gameId: string }) => void;
    // Mutable engine state is intentionally unknown until the engine migration.
    gamestate: (state: unknown) => void;
    cleargamestate: () => void;
}
export type SocketIoSocket = IoSocket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, Record<string, never>>;
export type SocketIoServer = IoServer<ClientToServerEvents, ServerToClientEvents, Record<string, never>, Record<string, never>>;
export type SocketRequest = IncomingMessage & { user?: UserData };
export type ClientEventArguments<Event extends keyof ClientToServerEvents> = Parameters<ClientToServerEvents[Event]>;
export type ServerEventArguments = { [Event in keyof ServerToClientEvents]:
    [event: Event, ...args: Parameters<ServerToClientEvents[Event]>]
}[keyof ServerToClientEvents];
