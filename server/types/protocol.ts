import type { ObjectId } from 'mongodb';
import type { CardData, CardType, EventData, PackData, RestrictedListData } from './cards.js';
import type { DeckData, DeckValidationStatus } from './deck.js';
import type { UserData, UserDetails, UserRole, UserSettings } from './user.js';

// Apply only to data contracts. Engine classes are intentionally kept outside
// these schemas; dates and MongoDB IDs cross JSON boundaries as strings.
export type Serialized<T> = T extends Date | ObjectId ? string
    : T extends readonly (infer Item)[] ? Serialized<Item>[]
    : T extends object ? { [Key in keyof T]: Serialized<T[Key]> }
    : T;

export interface PlayerMessageFragment {
    argType: 'player' | 'nonAvatarPlayer';
    name: string;
    role?: UserRole;
}
export interface CardMessageFragment {
    argType: 'card';
    code: string;
    title: string;
    type: CardType;
    uuid: string;
}
export type MessageFragments = (string | number | PlayerMessageFragment | CardMessageFragment)[];
export interface ChatMessageDto {
    date: string;
    message: string | MessageFragments | { alert: { type: string; message: string | MessageFragments } };
}

export interface PlayerSummaryDto {
    id: string;
    lobbyId?: string;
    name: string;
    left?: boolean;
    owner?: boolean;
    role?: UserRole;
    settings?: UserSettings;
    outfit?: string;
    legend?: string;
    deck: { name?: string; selected?: boolean; status?: DeckValidationStatus };
    user?: Serialized<UserData> | false;
}

export interface GameSummaryDto {
    id: string;
    name: string;
    owner: string;
    createdAt: string;
    startedAt?: string;
    started?: boolean;
    gameType?: string;
    allowSpectators?: boolean;
    showHand?: boolean;
    needsPassword?: boolean;
    password?: string;
    node?: string;
    event?: Serialized<EventData>;
    restrictedList?: Serialized<RestrictedListData>;
    players: Record<string, PlayerSummaryDto>;
    spectators: { id: string; lobbyId?: string; name: string; settings?: UserSettings }[];
    messages?: ChatMessageDto[];
    soloPlayer?: SoloPlayerDto;
    useGameTimeLimit?: boolean;
    gameTimeLimit?: number | string;
}

export interface SoloPlayerDto {
    name: string;
    user: { username: string; settings: UserSettings; forSoloPlayer: true };
    isAutomaton: true;
    deck?: Serialized<DeckData>;
}

export interface StartPlayerDto {
    id: string;
    name: string;
    user: Serialized<UserDetails>;
    owner?: boolean;
    left?: boolean;
    deck?: Serialized<DeckData>;
    outfit?: { cardData: Serialized<CardData> };
    legend?: { cardData: Serialized<CardData> };
}

export interface StartGameDto {
    id: string;
    name: string;
    owner: Serialized<UserDetails>;
    createdAt: string;
    event?: Serialized<EventData>;
    restrictedList?: Serialized<RestrictedListData>;
    gameType?: string;
    allowSpectators?: boolean;
    showHand?: boolean;
    soloPlayer?: SoloPlayerDto;
    players: Record<string, StartPlayerDto>;
    spectators: Record<string, StartPlayerDto>;
    useGameTimeLimit?: boolean;
    gameTimeLimit?: number | string;
    rematch?: boolean;
    password?: string;
}

export interface SavedGameDto {
    id?: string;
    gameId: string;
    startedAt?: string;
    finishedAt?: string;
    gameType?: string;
    eventName?: string;
    players: { name: string; outfit: string; legend?: string; standaloneDeckId?: string }[];
    winner?: string;
    winReason?: string;
    soloScore?: number | {
        totalCost: number;
        ghostRock: number;
        aboveCP?: number;
        aboveInf?: number;
        oppDead: number;
        myDead: number;
        numOfDays: number;
        finalScore: number;
    };
}

export interface RouterToNodePayloads {
    PING: undefined;
    STARTGAME: StartGameDto;
    // The receiver consumes only the game ID from this legacy payload.
    SPECTATOR: { game: Pick<GameSummaryDto, 'id'>; user: Serialized<UserDetails> };
    CONNECTFAILED: { gameId: string; username: string };
    CLOSEGAME: { gameId: string };
    CARDDATA: {
        cardData: Record<string, Serialized<CardData>>;
        packData: Serialized<PackData>[];
        restrictedListData: Serialized<RestrictedListData>[];
    };
    RESTART: Record<string, never>;
}

export interface NodeToRouterPayloads {
    HELLO: {
        maxGames?: number;
        version: string;
        address: string;
        port: number | string;
        protocol: 'http' | 'https';
        games: GameSummaryDto[];
    };
    PONG: undefined;
    GAMEWIN: { game: SavedGameDto };
    REMATCH: { game: SavedGameDto };
    // This field contains an ID, whereas GAMEWIN/REMATCH contain save data.
    GAMECLOSED: { game: string };
    PLAYERLEFT: { gameId: string; game: SavedGameDto; player: string; spectator: boolean };
}

export type CommandMessage<Payloads> = {
    [Command in keyof Payloads]: undefined extends Payloads[Command]
        ? { command: Command; arg?: Payloads[Command] }
        : { command: Command; arg: Payloads[Command] }
}[keyof Payloads];
export type RouterToNodeMessage = CommandMessage<RouterToNodePayloads>;
export type NodeToRouterMessage = CommandMessage<NodeToRouterPayloads>;

// Tuple unions keep a command paired with its wire payload, including
// argument-free heartbeats.
export type CommandArguments<Payloads> = {
    [Command in keyof Payloads]: undefined extends Payloads[Command]
        ? [command: Command, arg?: Payloads[Command]]
        : [command: Command, arg: Payloads[Command]]
}[keyof Payloads];
export type RouterCommandArguments = CommandArguments<RouterToNodePayloads>;
export type WorkerCommandArguments = CommandArguments<NodeToRouterPayloads>;

export interface GameNode {
    identity: string;
    maxGames?: number;
    numGames: number;
    address: string;
    port: number | string;
    protocol: 'http' | 'https';
    version: string;
    disabled?: boolean;
    disconnected?: boolean;
    lastMessage?: number;
    pingSent?: number;
}
export interface GameNodeStatus {
    name: string;
    numGames: number;
    status: 'active' | 'disabled' | 'disconnected';
    version: string;
}
