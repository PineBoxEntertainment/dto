import Ajv from 'ajv';
import type { AnySchema } from 'ajv';
import type { SuccessAction, SuccessPayloads } from '../reducers/actions';

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const string = { type: 'string' };
const number = { type: 'number' };
const boolean = { type: 'boolean' };
const nullable = (schema: AnySchema): AnySchema => ({ anyOf: [schema, { type: 'null' }] });
const array = (items: AnySchema): AnySchema => ({ type: 'array', items });
const object = (properties: Record<string, AnySchema>, required: string[] = []) =>
    ({ type: 'object' as const, properties, required });
const strings = array(string);
const timer = object({ actions: boolean, abilities: boolean, shootoutAbilities: boolean, windowTimer: number });
const settings = object({ windowTimer: number, background: string, cardSize: string, showBgTexture: boolean, timerSettings: nullable(timer) });
const permissions = { type: 'object', additionalProperties: boolean };
const session = object({ id: string, ip: string, lastUsed: string }, ['id', 'ip', 'lastUsed']);
const user = object({ _id: string, username: string, email: string, settings, permissions,
    verified: nullable(boolean), enableGravatar: nullable(boolean), avatarLink: string,
    discord: object({ server: string, channel: string }), blockList: strings },
['username', 'email', 'settings', 'permissions', 'avatarLink', 'discord', 'blockList']);
const adminUser = { ...user, properties: { ...user.properties,
    disabled: boolean, linkedAccounts: strings,
    tokens: array(object({ _id: string, token: string, exp: string, ip: string, lastUsed: string }, ['_id', 'token', 'exp'])) },
required: ['username', 'email', 'settings', 'permissions', 'avatarLink', 'blockList'] };
const refreshToken = object({ id: string, username: string, token: string }, ['id', 'username', 'token']);
const cardProperties: Record<string, AnySchema> = {};
for(const key of ['code', 'title', 'type', 'keywords', 'text', 'flavor', 'illustrator', 'pack', 'pack_code', 'shooter',
    'value', 'url', 'imagesrc', 'last-modified', '_id']) {
    cardProperties[key] = string;
}
for(const key of ['cost', 'rank', 'upkeep', 'production', 'bullets', 'influence', 'control', 'wealth']) {
    cardProperties[key] = nullable(number);
}
for(const key of ['number', 'quantity', 'cyclenumber']) {
    cardProperties[key] = number;
}
for(const key of ['isMultiple', 'custom', 'scripted', 'starting']) {
    cardProperties[key] = boolean;
}
for(const key of ['gang', 'gang_code', 'gang_letter']) {
    cardProperties[key] = { anyOf: [string, strings] };
}
cardProperties.suit = nullable(string);
cardProperties.octgnid = nullable(string);
cardProperties.type_code = { enum: ['outfit', 'dude', 'deed', 'goods', 'spell', 'action', 'joker', 'legend'] };
const card = object(cardProperties, ['code', 'title', 'type', 'type_code']);
const cardReference = object(cardProperties, ['code']);
const pack = object({ _id: string, code: string, name: string, number, cyclenumber: number,
    available: string, known: number, total: number, url: string, isPt: boolean }, ['code', 'name']);
const restrictedProperties = { _id: string, name: string, date: string, issuer: string, cardSet: string,
    version: string, restricted: strings, restrictedFrom: string, restrictedUpTo: string, banned: strings,
    isPt: boolean, official: boolean, defaultRestrictedList: string, useDefaultRestrictedList: boolean, default: boolean };
const restricted = object(restrictedProperties, ['_id', 'name']);
const event = object({ ...restrictedProperties, useDefaultRestrictedList: boolean }, ['_id']);
const restrictedValidation = object({ name: string, valid: boolean, restrictedRules: boolean, noBannedCards: boolean,
    errors: strings, restrictedCards: array(cardReference), bannedCards: array(cardReference) },
['name', 'valid', 'restrictedRules', 'noBannedCards', 'errors', 'restrictedCards', 'bannedCards']);
const status = object({ basicRules: boolean, restrictedRules: boolean, noBannedCards: boolean,
    restrictedLists: array(restrictedValidation), noUnreleasedCards: boolean, drawCount: number, extendedStatus: strings },
['basicRules', 'restrictedRules', 'noBannedCards', 'restrictedLists', 'noUnreleasedCards', 'drawCount']);
const deck = object({ _id: string, username: string, name: string, outfit: cardReference,
    legend: nullable(cardReference), drawCards: array(object({ card: cardReference, count: number, starting: number }, ['card', 'count'])),
    lastUpdated: string, standaloneDeckId: string, selected: boolean, status }, ['name', 'outfit', 'drawCards']);
const news = object({ _id: string, poster: string, text: string, datePublished: string }, ['poster', 'text', 'datePublished']);
const ban = object({ _id: string, ip: string, user: string, added: string }, ['ip', 'user', 'added']);
const envelope = (properties: Record<string, AnySchema> = {}, required = Object.keys(properties)): AnySchema =>
    object({ success: { const: true }, ...properties }, ['success', ...required]);
const empty = envelope();
const schemas: Record<keyof SuccessPayloads, AnySchema> = {
    ACCOUNT_REGISTERED: empty, ACCOUNT_LOGGEDOUT: empty, ACCOUNT_PASSWORDRESET: empty,
    ACCOUNT_FORGOTPASSWORD: empty, ACCOUNT_ACTIVATED: empty, ACCOUNT_AVATAR_UPDATE: empty,
    ACCOUNT_LINK_RESPONSE: empty, ACCOUNT_UNLINKED: empty, USER_SAVED: empty, DECK_SAVED: empty,
    EVENT_SAVED: empty, MESSAGE_REMOVED: empty,
    ACCOUNT_LOGGEDIN: envelope({ user, token: string, refreshToken }),
    ACCOUNT_AUTH_VERIFIED: envelope({ user }),
    PROFILE_SAVED: envelope({ user, token: string }, ['user']),
    RECEIVE_FINDUSER: envelope({ user: adminUser, linkedAccounts: strings }, []),
    RECEIVE_BANLIST: envelope({ banlist: array(ban) }), BANLIST_ADDED: envelope({ entry: ban }),
    BANLIST_DELETED: envelope({ id: string }),
    RECEIVE_CARDS: envelope({ cards: { type: 'object', additionalProperties: card } }),
    RECEIVE_PACKS: envelope({ packs: array(pack) }), RECEIVE_RESTRICTED_LIST: envelope({ restrictedList: array(restricted) }),
    RECEIVE_STANDALONE_DECKS: envelope({ decks: array(deck) }), RECEIVE_DECKS: envelope({ decks: array(deck) }),
    RECEIVE_DECK: envelope({ deck }), DECK_DELETED: envelope({ deckId: string }),
    RECEIVE_EVENTS: envelope({ events: array(event) }), EVENT_DELETED: envelope({ eventId: string }),
    RECEIVE_NEWS: envelope({ news: array(news) }), NEWS_ADDED: envelope({ newsItem: news }),
    NEWS_SAVED: envelope({ id: string, text: string }), NEWS_DELETED: envelope({ id: string }),
    RECEIVE_BLOCKLIST: envelope({ blockList: strings }), RECEIVE_SESSIONS: envelope({ tokens: array(session) }),
    SESSION_REMOVED: envelope({ tokenId: string }),
    BLOCKLIST_ADDED: envelope({ username: string, user }), BLOCKLIST_DELETED: envelope({ username: string, user })
};
const ajv = new Ajv();
const validators = Object.fromEntries(Object.entries(schemas).map(([type, schema]) => [type, ajv.compile(schema)]));

function normalizeDeckReference(value: unknown): unknown {
    if(!isRecord(value) || typeof value.quantity !== 'string' || !/^\d+$/.test(value.quantity)) {
        return value;
    }
    const quantity = Number(value.quantity);
    return Number.isSafeInteger(quantity) ? {...value, quantity} : value;
}
function normalizeDeck(value: unknown): unknown {
    if(!isRecord(value)) {
        return value;
    }
    return {...value, outfit:normalizeDeckReference(value.outfit),
        ...(value.legend === undefined ? {} : {legend:normalizeDeckReference(value.legend)}),
        drawCards:Array.isArray(value.drawCards) ? value.drawCards.map((entry: unknown) => isRecord(entry) ? {...entry,card:normalizeDeckReference(entry.card)} : entry) : value.drawCards};
}
export function decodeSuccess<Type extends keyof SuccessPayloads>(type: Type, response: unknown): SuccessAction | undefined {
    // Historical standalone deck references contain numeric quantity strings.
    // Normalize that known field without weakening full catalogue validation.
    if(isRecord(response)) {
        if((type === 'RECEIVE_STANDALONE_DECKS' || type === 'RECEIVE_DECKS') && Array.isArray(response.decks)) {
            response = {...response,decks:response.decks.map(normalizeDeck)};
        } else if(type === 'RECEIVE_DECK') {
            response = {...response,deck:normalizeDeck(response.deck)};
        }
    }
    if(!validators[type]?.(response)) {
        return;
    }
    // Schema validation owns the unknown JSON boundary. The cast recovers the
    // correlation between the chosen action discriminant and its validated data.
    return { type, response } as SuccessAction;
}

export function readTokenResponse(response: unknown): string | undefined {
    if(isRecord(response) && response.success === true && typeof response.token === 'string') {
        return response.token;
    }
    return undefined;
}
