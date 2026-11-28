// Browser JSON shapes only: dates and database identifiers have crossed the wire.
export type DatabaseId = string;
export type UserRole = 'admin' | 'contributor' | 'supporter' | 'user';
export type CardType = 'outfit' | 'dude' | 'deed' | 'goods' | 'spell' | 'action' | 'joker' | 'legend';
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export interface TimerSettings {
    actions?: boolean;
    abilities?: boolean;
    shootoutAbilities?: boolean;
    windowTimer?: number;
}

export interface UserSettings {
    windowTimer?: number;
    background?: string;
    cardSize?: string;
    showBgTexture?: boolean;
    timerSettings?: TimerSettings | null;
}

export interface UserPermissions {
    isAdmin?: boolean;
    isContributor?: boolean;
    isSupporter?: boolean;
    canManageGames?: boolean;
    canManageNodes?: boolean;
    canManageMotd?: boolean;
    canManageBanlist?: boolean;
    canManageEvents?: boolean;
    canModerateChat?: boolean;
    canEditNews?: boolean;
    canManageUsers?: boolean;
    canManagePermissions?: boolean;
}

export interface UserSummary {
    username: string;
    name: string;
    role: UserRole;
}

export interface UserDetails {
    _id?: DatabaseId;
    username: string;
    email: string;
    settings: UserSettings;
    permissions: UserPermissions;
    verified?: boolean | null;
    enableGravatar?: boolean | null;
    avatarLink: string;
    discord: { server?: string; channel?: string };
    blockList: string[];
}

export interface RefreshToken {
    id: DatabaseId;
    username: string;
    token: string;
}

export interface CardData {
    _id?: DatabaseId;
    code: string;
    title: string;
    type: string;
    type_code: CardType;
    suit?: string | null;
    keywords?: string;
    text?: string;
    cost?: number | null;
    gang?: string | string[];
    gang_code?: string | string[];
    gang_letter?: string | string[];
    flavor?: string;
    illustrator?: string;
    number?: number;
    quantity?: number;
    pack?: string;
    pack_code?: string;
    cyclenumber?: number;
    shooter?: string;
    rank?: number | null;
    upkeep?: number | null;
    production?: number | null;
    bullets?: number | null;
    influence?: number | null;
    control?: number | null;
    wealth?: number | null;
    octgnid?: string | null;
    value?: string;
    url?: string;
    imagesrc?: string;
    isMultiple?: boolean;
    custom?: boolean;
    scripted?: boolean;
    starting?: boolean;
    'last-modified'?: string;
}

export type CardReference = Pick<CardData, 'code'> & Partial<Omit<CardData, 'code'>>;

export interface PackData {
    _id?: DatabaseId;
    code: string;
    name: string;
    number?: number;
    cyclenumber?: number;
    available?: string;
    known?: number;
    total?: number;
    url?: string;
    isPt?: boolean;
}

export interface RestrictedList {
    _id: DatabaseId;
    name: string;
    date?: string;
    issuer?: string;
    cardSet?: string;
    version?: string;
    restricted?: string[];
    restrictedFrom?: string;
    restrictedUpTo?: string;
    banned?: string[];
    isPt?: boolean;
    official?: boolean;
    defaultRestrictedList?: string;
    useDefaultRestrictedList?: boolean;
    default?: boolean;
}

export interface EventData extends Partial<RestrictedList> {
    _id: DatabaseId;
    useDefaultRestrictedList?: boolean;
}

export interface RestrictedValidation {
    name: string;
    valid: boolean;
    restrictedRules: boolean;
    noBannedCards: boolean;
    errors: string[];
    restrictedCards: CardReference[];
    bannedCards: CardReference[];
}

export interface DeckStatus {
    basicRules: boolean;
    restrictedRules: boolean;
    noBannedCards: boolean;
    restrictedLists: RestrictedValidation[];
    noUnreleasedCards: boolean;
    drawCount: number;
    extendedStatus?: string[];
}

export interface Deck {
    _id?: DatabaseId;
    username?: string;
    name: string;
    outfit: CardReference;
    legend?: CardReference | null;
    drawCards: { card: CardReference; count: number; starting?: number }[];
    lastUpdated?: string;
    standaloneDeckId?: string;
    selected?: boolean;
    status?: DeckStatus;
}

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
export type MessageText = string | MessageFragments;
export interface GameMessage {
    date: string;
    message: MessageText | { alert: { type: string; message: MessageText } };
}

export interface LobbyMessage {
    _id?: DatabaseId;
    user: UserSummary;
    message: string;
    time: string;
    type?: string;
    motdType?: string;
}

export type MotdWrite = Partial<Pick<LobbyMessage, 'message' | 'user' | 'time' | 'motdType'>>;
export type MotdMessage = { [Key in keyof MotdWrite]: MotdWrite[Key] | null } & { _id?: DatabaseId; type: 'motd' };

export interface NewsItem {
    _id?: DatabaseId;
    poster: string;
    text: string;
    datePublished: string;
}
