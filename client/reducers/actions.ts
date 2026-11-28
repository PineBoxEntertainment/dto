import type { CardData, Deck, EventData, LobbyMessage, MotdMessage, MotdWrite, NewsItem,
    PackData, RefreshToken, RestrictedList, UserDetails, UserSummary } from '../contracts/data';
import type { GameState, GameSummary } from '../contracts/game';
import type { ClientSocket, GameNodeStatus, Handoff } from '../contracts/socket';
import type { AdminUser, BanlistEntry, ContextMenuItem, EditableDeck, Session } from './state';

// Success payloads after the API middleware has accepted the response envelope.
export interface SuccessPayloads {
    ACCOUNT_REGISTERED: object;
    ACCOUNT_LOGGEDIN: { user: UserDetails; token: string; refreshToken: RefreshToken };
    ACCOUNT_LOGGEDOUT: object;
    ACCOUNT_PASSWORDRESET: object;
    ACCOUNT_FORGOTPASSWORD: object;
    ACCOUNT_ACTIVATED: object;
    ACCOUNT_AUTH_VERIFIED: { user: UserDetails };
    ACCOUNT_AVATAR_UPDATE: object;
    PROFILE_SAVED: { user: UserDetails; token?: string };
    ACCOUNT_LINK_RESPONSE: object;
    ACCOUNT_UNLINKED: object;
    RECEIVE_FINDUSER: { user?: AdminUser; linkedAccounts?: string[] };
    USER_SAVED: object;
    RECEIVE_BANLIST: { banlist: BanlistEntry[] };
    BANLIST_ADDED: { entry: BanlistEntry };
    BANLIST_DELETED: { id: string };
    RECEIVE_CARDS: { cards: Record<string, CardData> };
    RECEIVE_PACKS: { packs: PackData[] };
    RECEIVE_RESTRICTED_LIST: { restrictedList: RestrictedList[] };
    RECEIVE_STANDALONE_DECKS: { decks: Deck[] };
    RECEIVE_DECKS: { decks: Deck[] };
    RECEIVE_DECK: { deck: Deck };
    DECK_SAVED: object;
    DECK_DELETED: { deckId: string };
    RECEIVE_EVENTS: { events: EventData[] };
    EVENT_SAVED: object;
    EVENT_DELETED: { eventId: string };
    RECEIVE_NEWS: { news: NewsItem[] };
    NEWS_ADDED: { newsItem: NewsItem };
    NEWS_SAVED: { id: string; text: string };
    NEWS_DELETED: { id: string };
    RECEIVE_BLOCKLIST: { blockList: string[] };
    RECEIVE_SESSIONS: { tokens: Session[] };
    SESSION_REMOVED: { tokenId: string };
    BLOCKLIST_ADDED: { username: string; user: UserDetails };
    BLOCKLIST_DELETED: { username: string; user: UserDetails };
    MESSAGE_REMOVED: object;
}
export type SuccessAction = { [Type in keyof SuccessPayloads]:
    { type: Type; response: SuccessPayloads[Type] }
}[keyof SuccessPayloads];

export interface LobbyPayloads {
    games: [GameSummary[]];
    newgame: [GameSummary[]];
    removegame: [GameSummary[]];
    updategame: [GameSummary[]];
    users: [UserSummary[]];
    newuser: [UserSummary];
    userleft: [UserSummary];
    passworderror: [string];
    lobbychat: [LobbyMessage];
    lobbymessages: [LobbyMessage[]];
    nochat: [];
    removemessage: [string];
    banner: [string];
    motd: [MotdWrite | MotdMessage | undefined];
    gamestate: [GameState | undefined, string | undefined];
    cleargamestate: [];
}
export type LobbyAction = { [Message in keyof LobbyPayloads]: {
    type: 'LOBBY_MESSAGE_RECEIVED' | 'LOBBY_MESSAGE_DELETED';
    message: Message;
    args: LobbyPayloads[Message];
} }[keyof LobbyPayloads];

export type RequestType = 'REGISTER_ACCOUNT' | 'LOGIN_ACCOUNT' | 'LOGOUT_ACCOUNT' | 'FORGOTPASSWORD_ACCOUNT' |
    'RESETPASSWORD_ACCOUNT' | 'ACTIVATE_ACCOUNT' | 'ACCOUNT_VERIFY_AUTH' | 'ACCOUNT_UPDATE_AVATAR' |
    'REQUEST_FINDUSER' | 'SAVE_USER' | 'REQUEST_BANLIST' | 'ADD_BANLIST' | 'DELETE_BANLIST' |
    'REQUEST_CARDS' | 'REQUEST_PACKS' | 'REQUEST_RESTRICTED_LIST' | 'REQUEST_STANDALONE_DECKS' |
    'REQUEST_DECKS' | 'REQUEST_DECK' | 'SAVE_DECK' | 'DELETE_DECK' | 'REQUEST_EVENTS' | 'SAVE_EVENT' |
    'DELETE_EVENT' | 'REQUEST_NEWS' | 'ADD_NEWS' | 'SAVE_NEWS' | 'DELETE_NEWS' | 'REQUEST_SESSIONS' |
    'REMOVE_SESSION' | 'REQUEST_BLOCKLIST' | 'ADD_BLOCKLIST' | 'DELETE_BLOCKLIST' | 'SAVE_PROFILE' | 'REMOVE_MESSAGE';
type EmptyType = RequestType | 'CLEAR_LINK_STATUS' | 'CLEAR_USER_STATUS' | 'CLEAR_BANLIST_STATUS' |
    'ADD_DECK' | 'CLEAR_DECK_STATUS' | 'GAME_SOCKET_CONNECT_FAILED' | 'GAME_SOCKET_DISCONNECTED' |
    'GAME_SOCKET_RECONNECTING' | 'GAME_SOCKET_RECONNECTED' | 'GAME_SOCKET_CONNECT_ERROR' |
    'LOBBY_CONNECTED' | 'LOBBY_DISCONNECTED' | 'LOBBY_RECONNECTING' | 'CANCEL_PASSWORD_JOIN' |
    'START_NEWGAME' | 'CANCEL_NEWGAME' | 'CLEAR_GAMESTATE' | 'CLEAR_CHAT_STATUS' | 'CLEAR_NEWS_STATUS' |
    'STOP_ABILITY_TIMER' | 'CLEAR_BLOCKLIST_STATUS' | 'CLEAR_SESSION_STATUS' | 'CLEAR_PROFILE_STATUS' | 'GAME_STARTING';

export type AppAction = SuccessAction | LobbyAction | { [Type in EmptyType]: { type: Type } }[EmptyType] |
    { type: 'API_LOADING' | 'API_LOADED' | 'API_FAILURE'; request: string; status?: number; message?: string } |
    { type: 'SET_AUTH_TOKENS'; token: string; refreshToken?: RefreshToken } |
    { type: 'NODE_STATUS_RECEIVED'; status: GameNodeStatus[] } |
    { type: 'SET_CURRENT_RESTRICTED_LIST'; currentRestrictedList?: RestrictedList } |
    { type: 'SELECT_DECK' | 'UPDATE_DECK'; deck: EditableDeck } |
    { type: 'LOAD_EVENT_EDITOR'; eventId?: string } |
    { type: 'GAME_SOCKET_CONNECTED' | 'LOBBY_CONNECTING'; socket: ClientSocket } |
    { type: 'GAME_SOCKET_CONNECTING'; host: string; socket: ClientSocket } |
    { type: 'GAME_SOCKET_CLOSED'; message?: string } |
    { type: 'HANDOFF_RECEIVED'; details: Handoff } |
    { type: 'JOIN_PASSWORD_GAME'; game: GameSummary; joinType: 'join' | 'watch' } |
    { type: 'NAVIGATE'; newPath: string; search?: string } |
    { type: 'SET_CONTEXT_MENU'; menu: ContextMenuItem[] } |
    { type: 'SET_URL'; path: string } |
    { type: 'START_ABILITY_TIMER'; startTime: Date; limit: number; handle: number } |
    { type: 'SOCKET_MESSAGE_SENT'; message: string };
