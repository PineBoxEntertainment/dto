import type { GameState, GameSummary } from './game';
import type { LobbyMessage, MotdMessage, MotdWrite, UserSummary } from './data';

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
    gameTimeLimit?: number | string;
}

export interface CardMenuItem {
    command?: string;
    method?: string;
    // Engine-defined prompt/menu arguments remain unknown at this boundary.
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

export interface Handoff {
    address: string;
    port: number | string;
    protocol: 'http' | 'https';
    name: string;
    authToken: string;
    gameId: string;
}

export interface GameNodeStatus {
    name: string;
    numGames: number;
    status: 'active' | 'disabled' | 'disconnected';
    version: string;
}

export interface ServerToClientEvents {
    authfailed: () => void;
    banner: (notice: string) => void;
    users: (users: UserSummary[]) => void;
    newuser: (user: UserSummary) => void;
    userleft: (user: UserSummary) => void;
    games: (games: GameSummary[]) => void;
    newgame: (games: GameSummary[]) => void;
    updategame: (games: GameSummary[]) => void;
    removegame: (games: GameSummary[]) => void;
    lobbymessages: (messages: LobbyMessage[]) => void;
    lobbychat: (message: LobbyMessage) => void;
    removemessage: (id: string) => void;
    motd: (message?: MotdWrite | MotdMessage) => void;
    passworderror: (message: string) => void;
    nochat: () => void;
    nodestatus: (nodes: GameNodeStatus[]) => void;
    handoff: (details: Handoff) => void;
    gamestate: (state: GameState) => void;
    cleargamestate: () => void;
}

export type ClientEventArguments = { [Event in keyof ClientToServerEvents]:
    [event: Event, ...args: Parameters<ClientToServerEvents[Event]>]
}[keyof ClientToServerEvents];

export interface ClientLifecycleEvents {
    connect: () => void;
    disconnect: (reason: string) => void;
    connect_error: (error: Error) => void;
}

type IncomingEvents = ServerToClientEvents & ClientLifecycleEvents;

// The browser-facing port is independent of Node/Socket.IO server declarations.
// The installed client's lifecycle/manager surface is described in transport.ts.
export interface ClientSocket {
    closing?: boolean;
    emit(...args: ClientEventArguments): this;
    on<Event extends keyof IncomingEvents>(event: Event, callback: IncomingEvents[Event]): this;
    off<Event extends keyof IncomingEvents>(event: Event, callback: IncomingEvents[Event]): this;
    disconnect(): this;
}
