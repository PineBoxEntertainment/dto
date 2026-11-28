import { ObjectId } from 'mongodb';
import type { CardReference, CardType } from '../types/cards.js';
import type { DeckWriteRequest, DeckCardEntry } from '../types/deck.js';
import type { UserPermissions, UserSettings, TimerSettings, DatabaseId } from '../types/user.js';
import { HttpError } from './http.js';

export type Guard<T> = (value: unknown) => value is T;
type Shape<T> = { [Key in keyof T]-?: Guard<T[Key]> };
export const string: Guard<string> = (value): value is string => typeof value === 'string';
export const boolean: Guard<boolean> = (value): value is boolean => typeof value === 'boolean';
export const number: Guard<number> = (value): value is number => typeof value === 'number' && Number.isFinite(value);
export const databaseId: Guard<DatabaseId> = (value): value is DatabaseId => string(value) || value instanceof ObjectId;
export const isRecord: Guard<Record<string, unknown>> = (value): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
export function optional<T>(guard: Guard<T>): Guard<T | undefined> {
    return (value): value is T | undefined => value === undefined || guard(value);
}
export function nullable<T>(guard: Guard<T>): Guard<T | null> {
    return (value): value is T | null => value === null || guard(value);
}
export function array<T>(guard: Guard<T>): Guard<T[]> {
    return (value): value is T[] => Array.isArray(value) && value.every((item: unknown) => guard(item));
}
export function object<T extends object>(shape: Shape<T>): Guard<T> {
    return (value): value is T => isRecord(value) && Object.entries<Guard<unknown>>(shape).every(([key, guard]) => guard(value[key]));
}
export function read<T>(guard: Guard<T>, value: unknown, message = 'Invalid request body'): T {
    if(!guard(value)) {
        throw new HttpError(400, message);
    }
    // Guards retain compatible extra fields rather than rewriting payloads.
    return value;
}

const optString = optional(string);
const optBoolean = optional(boolean);
const optNumber = optional(number);
const optionalNullNumber = optional(nullable(number));
const stringOrStrings: Guard<string | string[]> = (value): value is string | string[] => string(value) || array(string)(value);
const cardType: Guard<CardType> = (value): value is CardType => string(value) && ['outfit', 'dude', 'deed', 'goods', 'spell', 'action', 'joker', 'legend'].includes(value);
export const cardReference = object<CardReference>({
    _id: optional(databaseId), code: string, title: optString, type: optString, type_code: optional(cardType),
    suit: optional(nullable(string)), keywords: optString, text: optString, cost: optionalNullNumber,
    gang: optional(stringOrStrings), gang_code: optional(stringOrStrings), gang_letter: optional(stringOrStrings),
    flavor: optString, illustrator: optString, number: optNumber, quantity: optNumber, pack: optString,
    pack_code: optString, cyclenumber: optNumber, shooter: optString, rank: optionalNullNumber,
    upkeep: optionalNullNumber, production: optionalNullNumber, bullets: optionalNullNumber, influence: optionalNullNumber,
    control: optionalNullNumber, wealth: optionalNullNumber, octgnid: optional(nullable(string)), value: optString,
    url: optString, imagesrc: optString, isMultiple: optBoolean, custom: optBoolean, scripted: optBoolean,
    starting: optBoolean, 'last-modified': optString
});
const deckCard = object<DeckCardEntry>({ card: cardReference, count: number, starting: optNumber });
export const deckWrite = object<Omit<DeckWriteRequest, 'username' | 'id'> & { username?: string }>({
    username: optString, deckName: string, outfit: cardReference, legend: optional(nullable(cardReference)), drawCards: array(deckCard)
});
export const permissions = object<UserPermissions>({
    isAdmin: optBoolean, isContributor: optBoolean, isSupporter: optBoolean, canManageGames: optBoolean,
    canManageNodes: optBoolean, canManageMotd: optBoolean, canManageBanlist: optBoolean, canManageEvents: optBoolean,
    canModerateChat: optBoolean, canEditNews: optBoolean, canManageUsers: optBoolean, canManagePermissions: optBoolean
});
const timers = object<TimerSettings>({ actions: optBoolean, abilities: optBoolean, shootoutAbilities: optBoolean, windowTimer: optNumber });
export const settings = object<UserSettings>({
    windowTimer: optNumber, background: optString, cardSize: optString, showBgTexture: optBoolean, timerSettings: optional(nullable(timers))
});
export const credentials = object<{ username?: string; password?: string; email?: string; enableGravatar?: boolean | null }>({
    username: optString, password: optString, email: optString, enableGravatar: optional(nullable(boolean))
});
export const activation = object<{ id?: string; token?: string; newPassword?: string }>({ id: optString, token: optString, newPassword: optString });
export const refreshBody = object<{ token?: { username: string; id: string; token?: string } }>({
    token: optional(object({ username: string, id: string, token: optString }))
});
export const logoutBody = object<{ tokenId?: string }>({ tokenId: optString });
export const usernameBody = object<{ username: string }>({ username: string });
export const resetBody = object<{ username: string; captcha: string }>({ username: string, captcha: string });
export const profileBody = object<{ data: { email: string; password?: string; enableGravatar?: boolean | null; settings?: UserSettings | null } }>({
    data: object({ email: string, password: optString, enableGravatar: optional(nullable(boolean)), settings: optional(nullable(settings)) })
});
export const adminUserBody = object<{ userToChange: { permissions?: UserPermissions; verified?: boolean | null; disabled?: boolean | null } }>({
    userToChange: object({ permissions: optional(permissions), verified: optional(nullable(boolean)), disabled: optional(nullable(boolean)) })
});
export const eventBody = object<{ event: { name: string; restricted?: string[]; banned?: string[] } }>({
    event: object({ name: string, restricted: optional(array(string)), banned: optional(array(string)) })
});
export const deckBody = object<{ deck: Omit<DeckWriteRequest, 'username' | 'id'> & { username?: string } }>({ deck: deckWrite });
export const textBody = object<{ text: string }>({ text: string });
export const ipBody = object<{ ip: string }>({ ip: string });

export function jwtUserId(value: unknown): string | undefined {
    return isRecord(value) && string(value._id) && /^[a-f\d]{24}$/i.test(value._id) ? value._id : undefined;
}
