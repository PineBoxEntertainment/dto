import type { Serialized, RouterToNodeMessage, NodeToRouterMessage, StartGameDto, GameSummaryDto, SavedGameDto, StartPlayerDto, PlayerSummaryDto, SoloPlayerDto, ChatMessageDto, MessageFragments } from '../types/protocol.js';
import type { UserData, UserDetails, DefaultedUserSettings, LegacyPermissions } from '../types/user.js';
import type { CardData, EventData, PackData, RestrictedListData } from '../types/cards.js';
import type { DeckData, DeckValidationStatus, RestrictedListValidation } from '../types/deck.js';
import type { NewGameRequest, CardMenuItem, GameCommandPayloads, GameCommandArguments, ClientToServerEvents, ClientEventArguments } from '../types/socket.js';
import * as v from '../api/validation.js';
import type { Guard } from '../api/validation.js';

const optString = v.optional(v.string), optNumber = v.optional(v.number), optBoolean = v.optional(v.boolean);
const optSlotString = v.optional(v.nullable(v.string)), optSlotBoolean = v.optional(v.nullable(v.boolean));
const missing: Guard<undefined> = (value): value is undefined => value === undefined;
const numberOrString: Guard<number | string> = (value): value is number | string => v.number(value) || v.string(value);
const role: Guard<UserDetails['role']> = (value): value is UserDetails['role'] => ['admin', 'contributor', 'supporter', 'user'].some(role => role === value);
const protocol: Guard<'http' | 'https'> = (value): value is 'http' | 'https' => value === 'http' || value === 'https';
export function dictionary<T>(guard: Guard<T>): Guard<Record<string, T>> {
    return (value): value is Record<string, T> => v.isRecord(value) && Object.entries(value).every(([key, item]) =>
        !['__proto__', 'constructor', 'prototype'].includes(key) && guard(item));
}
const legacyPermissions: Guard<LegacyPermissions> = (value): value is LegacyPermissions => v.array(v.string)(value);
const permissionData: Guard<UserData['permissions']> = (value): value is UserData['permissions'] =>
    value === undefined || value === null || v.permissions(value) || legacyPermissions(value);
const fullSettings = v.object<DefaultedUserSettings>({
    windowTimer: v.number, background: v.string, cardSize: v.string, showBgTexture: v.boolean,
    timerSettings: v.object({ actions: v.boolean, abilities: v.boolean, shootoutAbilities: optBoolean, windowTimer: optNumber })
});
const userFields = {
    _id: optString, username: v.string, email: v.string, password: optString,
    disabled: v.optional(v.nullable(v.boolean)), permissions: permissionData,
    settings: v.optional(v.nullable(v.settings)), blockList: v.optional(v.nullable(v.array(v.string))),
    tokens: v.optional(v.array(v.object({ _id: v.string, token: v.string, exp: v.string, ip: optString, lastUsed: optString }))),
    activationToken: v.optional(v.nullable(v.string)), activationTokenExpiry: optString,
    activationExpiry: v.optional(v.nullable(v.string)), resetToken: v.optional(v.nullable(v.string)), tokenExpires: v.optional(v.nullable(v.string)),
    enableGravatar: v.optional(v.nullable(v.boolean)), verified: v.optional(v.nullable(v.boolean)),
    registered: v.optional(numberOrString), registerIp: optString,
    discord: v.optional(v.object({ server: optString, channel: optString }))
};
export const userData = v.object<Serialized<UserData>>(userFields);
const localDate: Guard<Date | string> = (value): value is Date | string => value instanceof Date || v.string(value);
// Lobby handshakes can attach DB-derived principals before any JSON boundary.
// Keep their ObjectIds/Dates intact while validating JWT and ZeroMQ data as JSON.
export const localUserData = v.object<UserData>({
    ...userFields, _id: v.optional(v.databaseId),
    registered: (value): value is UserData['registered'] => value === undefined || localDate(value) || v.number(value),
    tokens: v.optional(v.array(v.object({ _id: v.databaseId, token: v.string, exp: localDate, ip: optString, lastUsed: v.optional(localDate) })))
});
const { password: _password, tokens: _tokens, ...publicUserFields } = userFields;
export const userDetails = v.object<Serialized<UserDetails>>({
    ...publicUserFields, settings: fullSettings, permissions: v.permissions, blockList: v.array(v.string),
    avatarLink: v.string, role
});
const card: Guard<Serialized<CardData>> = (value): value is Serialized<CardData> => v.cardReference(value)
    && v.string(value.title) && v.string(value.type) && value.type_code !== undefined
    && (value._id === undefined || v.string(value._id));
const cardReference: Guard<Serialized<import('../types/cards.js').CardReference>> = (value): value is Serialized<import('../types/cards.js').CardReference> =>
    v.cardReference(value) && (value._id === undefined || v.string(value._id));
const pack = v.object<Serialized<PackData>>({
    _id: optString, code: v.string, name: v.string, number: optNumber, cyclenumber: optNumber, available: optString,
    known: optNumber, total: optNumber, url: optString, isPt: optBoolean
});
const eventFields = {
    _id: v.string, name: optString, date: optString, issuer: optString, cardSet: optString, version: optString,
    restricted: v.optional(v.array(v.string)), restrictedFrom: optString, restrictedUpTo: optString,
    banned: v.optional(v.array(v.string)), isPt: optBoolean, official: optBoolean, defaultRestrictedList: optString
};
const event = v.object<Serialized<EventData>>({ ...eventFields, useDefaultRestrictedList: optBoolean });
const restrictedList = v.object<Serialized<RestrictedListData>>({ ...eventFields, name: v.string });
const restrictedValidation = v.object<Serialized<RestrictedListValidation>>({
    name: v.string, valid: v.boolean, restrictedRules: v.boolean, noBannedCards: v.boolean,
    errors: v.array(v.string), restrictedCards: v.array(cardReference), bannedCards: v.array(cardReference)
});
const deckStatus = v.object<Serialized<DeckValidationStatus>>({
    basicRules: v.boolean, restrictedRules: v.boolean, noBannedCards: v.boolean, restrictedLists: v.array(restrictedValidation),
    noUnreleasedCards: v.boolean, drawCount: v.number, extendedStatus: v.optional(v.array(v.string))
});
const deck = v.object<Serialized<DeckData>>({
    _id: optString, username: optString, name: v.string, outfit: cardReference, legend: v.optional(v.nullable(cardReference)),
    drawCards: v.array(v.object({ card: cardReference, count: v.number, starting: optNumber })),
    lastUpdated: optString, standaloneDeckId: optString, selected: optBoolean, status: v.optional(deckStatus)
});
const soloPlayer = v.object<SoloPlayerDto>({
    name: v.string, user: v.object({ username: v.string, settings: v.settings, forSoloPlayer: (value): value is true => value === true }),
    isAutomaton: (value): value is true => value === true, deck: v.optional(deck)
});
const startPlayer = v.object<StartPlayerDto>({
    id: v.string, name: v.string, user: userDetails, owner: optBoolean, left: optBoolean, deck: v.optional(deck),
    outfit: v.optional(v.object({ cardData: card })), legend: v.optional(v.object({ cardData: card }))
});
export const startGame = v.object<StartGameDto>({
    id: v.string, name: v.string, owner: userDetails, createdAt: v.string,
    event: v.optional(event), restrictedList: v.optional(restrictedList), gameType: optString,
    allowSpectators: optBoolean, showHand: optBoolean, soloPlayer: v.optional(soloPlayer),
    players: dictionary(startPlayer), spectators: dictionary(startPlayer), useGameTimeLimit: optBoolean,
    gameTimeLimit: v.optional(numberOrString), rematch: optBoolean, password: optString
});
const playerSummary = v.object<PlayerSummaryDto>({
    id: v.string, lobbyId: optString, name: v.string, left: optBoolean, owner: optBoolean, role: v.optional(role),
    settings: v.optional(v.settings), outfit: optString, legend: optString,
    deck: v.object({ name: optString, selected: optBoolean, status: v.optional(deckStatus) }),
    user: (value): value is PlayerSummaryDto['user'] => value === undefined || value === false || userData(value)
});
const fragments: Guard<MessageFragments> = (value): value is MessageFragments => Array.isArray(value) && value.every((item: unknown) =>
    v.string(item) || v.number(item) || (v.isRecord(item) && (
        ((item.argType === 'player' || item.argType === 'nonAvatarPlayer') && v.string(item.name) && v.optional(role)(item.role))
        || (item.argType === 'card' && v.string(item.code) && v.string(item.title) && v.string(item.uuid)
            && v.cardReference({ code: item.code, type_code: item.type }))
    )));
const chatText: Guard<string | MessageFragments> = (value): value is string | MessageFragments => v.string(value) || fragments(value);
export const chatMessageContent: Guard<ChatMessageDto['message']> = (value): value is ChatMessageDto['message'] =>
    chatText(value) || v.object({ alert: v.object({ type: v.string, message: chatText }) })(value);
const chatMessage = v.object<ChatMessageDto>({ date: v.string, message: chatMessageContent });
export const gameSummary = v.object<GameSummaryDto>({
    id: v.string, name: v.string, owner: v.string, createdAt: v.string, startedAt: optString, started: optBoolean,
    gameType: optString, allowSpectators: optBoolean, showHand: optBoolean, needsPassword: optBoolean, password: optString,
    node: optString, event: v.optional(event), restrictedList: v.optional(restrictedList),
    players: dictionary(playerSummary), spectators: v.array(v.object({ id: v.string, lobbyId: optString, name: v.string, settings: v.optional(v.settings) })),
    messages: v.optional(v.array(chatMessage)), soloPlayer: v.optional(soloPlayer), useGameTimeLimit: optBoolean, gameTimeLimit: v.optional(numberOrString)
});
const score: Guard<SavedGameDto['soloScore']> = (value): value is SavedGameDto['soloScore'] => value === undefined || v.number(value)
    || v.object({ totalCost: numberOrString, ghostRock: v.number, aboveCP: optNumber, aboveInf: optNumber, oppDead: v.number,
        myDead: v.number, numOfDays: v.number, finalScore: numberOrString })(value);
export const savedGame = v.object<SavedGameDto>({
    id: optString, gameId: v.string, startedAt: optString, finishedAt: optString, gameType: optString, eventName: optString,
    players: v.array(v.object({ name: v.string, outfit: v.string, legend: optString, standaloneDeckId: optString })),
    winner: optString, winReason: optString, soloScore: score
});

export function isRouterMessage(value: unknown): value is RouterToNodeMessage {
    if(!v.isRecord(value)) {
        return false;
    }
    switch(value.command) {
        case 'PING': return missing(value.arg);
        case 'STARTGAME': return startGame(value.arg);
        case 'SPECTATOR': return v.object({ game: v.object({ id: v.string }), user: userDetails })(value.arg);
        case 'CONNECTFAILED': return v.object({ gameId: v.string, username: v.string })(value.arg);
        case 'CLOSEGAME': return v.object({ gameId: v.string })(value.arg);
        case 'CARDDATA': return v.object({ cardData: dictionary(card), packData: v.array(pack), restrictedListData: v.array(restrictedList) })(value.arg);
        case 'RESTART': return v.isRecord(value.arg) && Object.keys(value.arg).length === 0;
        default: return false;
    }
}
export function isWorkerMessage(value: unknown): value is NodeToRouterMessage {
    if(!v.isRecord(value)) {
        return false;
    }
    switch(value.command) {
        case 'HELLO': return v.object({ maxGames: optNumber, version: v.string, address: v.string, port: numberOrString, protocol, games: v.array(gameSummary) })(value.arg);
        case 'PONG': return missing(value.arg);
        case 'GAMEWIN': case 'REMATCH': return v.object({ game: savedGame })(value.arg);
        case 'GAMECLOSED': return v.object({ game: v.string })(value.arg);
        case 'PLAYERLEFT': return v.object({ gameId: v.string, game: savedGame, player: v.string, spectator: v.boolean })(value.arg);
        default: return false;
    }
}
function parse<T>(frames: readonly Buffer[], guard: Guard<T>): T {
    // Dealer messages contain a delimiter and payload; ROUTER additionally
    // supplies identity. Validate framing before parsing untrusted JSON.
    if(frames.length !== 2 || !frames[1]) {
        throw new Error('Invalid ZeroMQ frame count');
    }
    const value: unknown = JSON.parse(frames[1].toString());
    if(!guard(value)) {
        throw new Error('Invalid ZeroMQ command or payload');
    }
    return value;
}
export const parseRouterMessage = (frames: readonly Buffer[]): RouterToNodeMessage => parse(frames, isRouterMessage);
export const parseWorkerMessage = (frames: readonly Buffer[]): NodeToRouterMessage => parse(frames, isWorkerMessage);

type TupleShape<T extends readonly unknown[]> = { [Key in keyof T]: Guard<T[Key]> };
function tuple<T extends readonly unknown[]>(guards: TupleShape<T>): Guard<T> {
    return (value): value is T => Array.isArray(value) && value.length <= guards.length
        && guards.every((guard, index) => guard(value[index]));
}
const newGame = v.object<NewGameRequest>({
    name: v.string, eventId: v.string, restrictedListId: optString, spectators: optBoolean, showHand: optBoolean,
    gameType: optString, password: optString, quickJoin: optBoolean, useGameTimeLimit: optBoolean, gameTimeLimit: v.optional(numberOrString)
});
const menuItem = v.object<CardMenuItem>({ command: optString, method: optString, arg: (_value): _value is unknown => true, triggeringPlayer: optString });
const gameGuards: { [Command in keyof GameCommandPayloads]: Guard<GameCommandPayloads[Command]> } = {
    leavegame: tuple([]), concede: tuple([]), cardClicked: tuple([v.string]), outfitCardClicked: tuple([]),
    showDrawDeck: tuple([v.optional(v.nullable(v.boolean))]), chat: tuple([v.string]), discardFromDrawHand: tuple([v.string]),
    clearDrawHandSelection: tuple([]), shuffleDeck: tuple([]), drop: tuple([v.string, v.string, optSlotString, optSlotString]),
    menuButton: tuple([(_value): _value is unknown => true, optSlotString, optSlotString]), menuItemClick: tuple([v.string, menuItem]),
    toggleTimerSetting: (value): value is GameCommandPayloads['toggleTimerSetting'] => Array.isArray(value) && value.length === 2 && (value[0] === 'windowTimer' ? typeof value[1] === 'number' && Number.isInteger(value[1]) && value[1] >= 0 && value[1] <= 10 : ['actions', 'abilities', 'shootoutAbilities'].includes(value[0]) && typeof value[1] === 'boolean'),
    togglePauseTimer: tuple([]), changeStat: tuple([v.string, v.number, optSlotBoolean])
};
export const gameCommandArguments: Guard<GameCommandArguments> = (value): value is GameCommandArguments => {
    if(!Array.isArray(value) || !v.string(value[0])) {
        return false;
    }
    const command = value[0];
    if(!Object.hasOwn(gameGuards, command)) {
        return false;
    }
    // Key membership was checked above. Correlation is retained by the tuple union.
    return gameGuards[command as keyof GameCommandPayloads](value.slice(1));
};
const clientGuards: { [Event in keyof ClientToServerEvents]: Guard<ClientEventArguments<Event>> } = {
    authenticate: tuple([v.string]), lobbychat: tuple([v.string]), newgame: tuple([newGame]), joingame: tuple([v.string, optSlotString]),
    watchgame: tuple([v.string, optSlotString]), leavegame: tuple([]), startgame: tuple([v.string]), chat: tuple([v.string]),
    selectdeck: tuple([v.string, v.string, optSlotBoolean]), connectfailed: tuple([]), removegame: tuple([v.string]),
    clearsessions: tuple([v.string]), getnodestatus: tuple([]), togglenode: tuple([v.string]), restartnode: tuple([v.string]),
    motd: tuple([v.optional(v.nullable(v.object({ message: optString, motdType: optString, user: missing, time: missing })))]),
    game: gameCommandArguments
};
export function validateClientArguments<Event extends keyof ClientToServerEvents>(event: Event, args: unknown[]): args is ClientEventArguments<Event> {
    return clientGuards[event](args);
}
