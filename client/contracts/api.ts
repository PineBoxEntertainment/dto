import type { CardData, Deck, EventData, LobbyMessage, NewsItem, PackData, RefreshToken,
    RestrictedList, UserDetails } from './data';

export type ApiResult<Payload extends object> = ({ success: true } & Payload) | { success: false; message: string };

export interface Credentials {
    username: string;
    password: string;
}

export interface EventWrite extends Omit<EventData, '_id' | 'name'> {
    _id?: string;
    name: string;
    restricted: string[];
    banned: string[];
}

export interface ProfileWrite {
    email: string;
    password?: string;
    confirmPassword?: string;
    enableGravatar?: boolean;
    settings?: UserDetails['settings'];
}

export interface DeckWrite {
    deckName: string;
    outfit: Deck['outfit'];
    legend?: Deck['legend'];
    drawCards: Deck['drawCards'];
}

export interface ApiResponses {
    cards: ApiResult<{ cards: Record<string, CardData> }>;
    packs: ApiResult<{ packs: PackData[] }>;
    restrictedList: ApiResult<{ restrictedList: RestrictedList[] }>;
    events: ApiResult<{ events: EventData[] }>;
    decks: ApiResult<{ decks: Deck[] }>;
    deck: ApiResult<{ deck: Deck }>;
    login: ApiResult<{ user: UserDetails; token: string; refreshToken: RefreshToken }>;
    checkauth: ApiResult<{ user: UserDetails }>;
    token: ApiResult<{ user: UserDetails; token: string }>;
    messages: ApiResult<{ messages: LobbyMessage[] }>;
    news: ApiResult<{ news: NewsItem[] }>;
}

// HTTP errors can be plain text or {message} without the API success envelope.
export interface ApiFailure {
    status: number;
    message: string;
    response: unknown;
}
