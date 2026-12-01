import type { ReactNode } from 'react';
import type { CardData, Deck, DeckStatus, EventData, LobbyMessage, MotdMessage, MotdWrite,
    NewsItem, PackData, RefreshToken, RestrictedList, UserDetails, UserSummary } from '../contracts/data';
import type { GameState, GameSummary } from '../contracts/game';
import type { ClientSocket, GameNodeStatus } from '../contracts/socket';

// Drafts have no outfit until selected, and have no validation result yet.
export interface EditableDeck extends Omit<Deck, 'outfit' | 'status'> {
    outfit?: Deck['outfit'];
    status?: Partial<DeckStatus>;
    plotCards?: never[];
}
export interface CardsState {
    decks: EditableDeck[];
    standaloneDecks?: EditableDeck[];
    cards?: Record<string, CardData>;
    legends?: Record<string, CardData>;
    outfits?: Record<string, CardData>;
    packs?: PackData[];
    restrictedList?: RestrictedList[];
    currentRestrictedList?: RestrictedList;
    selectedDeck?: EditableDeck;
    singleDeck?: boolean;
    deckSaved?: boolean;
    deckDeleted?: boolean;
}
export interface AccountState {
    registered?: boolean;
    loggedIn?: boolean;
    loggedOut?: boolean;
    user?: UserDetails;
    passwordReset?: boolean;
    activated?: boolean;
    accountLinked?: boolean;
}
export interface AuthState {
    token?: string;
    refreshToken?: RefreshToken;
    user?: UserDetails;
    username?: string;
}
export interface BanlistEntry { _id?: string; ip: string; user: string; added: string }
export interface Session { id: string; ip: string; lastUsed: string }
export interface AdminUser extends Omit<UserDetails, 'discord'> {
    registered?: string | number;
    discord?: UserDetails['discord'];
    linkedAccounts?: string[];
    tokens?: { _id: string; token: string; exp: string; ip?: string; lastUsed?: string }[];
    disabled?: boolean;
}
export interface AdminState {
    banlist: BanlistEntry[];
    userSaved?: boolean;
    currentUser?: AdminUser;
    nodeStatus?: GameNodeStatus[];
    banlistAdded?: boolean;
    banlistDeleted?: boolean;
    banlistSaved?: boolean;
}
export interface ApiStatus { status?: number; message?: string; loading?: boolean; success?: boolean }
export type ApiState = Record<string, ApiStatus | undefined>;
export interface EventsState { events: EventData[]; eventSaved?: boolean; eventDeleted?: boolean }
export interface GamesState {
    socket?: ClientSocket;
    connecting?: boolean;
    connected?: boolean;
    gameHost?: string;
    gameId?: string;
}
export interface LobbyState {
    games: GameSummary[];
    users: UserSummary[];
    messages: LobbyMessage[];
    connecting?: boolean;
    connected?: boolean;
    socket?: ClientSocket;
    passwordGame?: GameSummary;
    passwordJoinType?: 'join' | 'watch';
    passwordError?: string;
    currentGame?: GameState;
    newGame?: boolean;
    lobbyError?: boolean;
    notice?: string;
    motd?: MotdWrite | MotdMessage;
}
export interface ContextMenuItem { text: string; onClick?: () => void; popup?: ReactNode }
export interface NavigationState { path?: string; search?: string; context?: ContextMenuItem[] }
export interface NewsState { news: NewsItem[]; newsAdded?: boolean; newsSaved?: boolean; newsDeleted?: boolean }
export interface PromptState {
    timerStartTime?: Date | null;
    timerLimit?: number | null;
    timerHandle?: ReturnType<typeof window.setTimeout> | null;
}
export interface UserState {
    blockList: string[];
    sessions?: Session[];
    sessionRemoved?: boolean;
    blockListAdded?: boolean;
    blockListDeleted?: boolean;
    profileSaved?: boolean;
}
