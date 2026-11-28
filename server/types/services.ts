import type { DatabaseId, UserSummary } from './user.js';
import type { EventData, RestrictedListData } from './cards.js';
import type { SavedGameDto } from './protocol.js';

export interface LobbyMessageData {
    _id?: DatabaseId;
    user: UserSummary;
    message: string;
    time: Date | string;
    type?: string;
    motdType?: string;
}

// Clearing the MOTD passes an empty object. The current MongoDB driver stores
// undefined $set values as null, so stored records differ from write inputs.
export type MotdWrite = Partial<Pick<LobbyMessageData, 'message' | 'user' | 'time' | 'motdType'>>;
type StoredMotdFields = { [Key in keyof MotdWrite]: MotdWrite[Key] | null };
export interface MotdMessageData extends StoredMotdFields {
    _id?: DatabaseId;
    type: 'motd';
}
export type MessageData = LobbyMessageData | MotdMessageData;

export interface NewsData {
    _id?: DatabaseId;
    poster: string;
    text: string;
    datePublished: Date | string;
}

export interface BanlistData {
    _id?: DatabaseId;
    ip: string;
    user: string;
    added: Date | string;
}

export type EventWrite = Pick<RestrictedListData, 'name' | 'restricted' | 'banned'>;
export type EventUpdate = EventWrite & { id: DatabaseId };
export type EventDocument = Omit<EventData, '_id'> & { _id?: DatabaseId };

// The lobby inserts Dates; game-node messages update the same fields as strings.
export interface SavedGameData extends Omit<SavedGameDto, 'id' | 'startedAt' | 'finishedAt'> {
    _id?: DatabaseId;
    id?: DatabaseId;
    startedAt?: Date | string;
    finishedAt?: Date | string;
    score?: SavedGameDto['soloScore'];
}

export interface OfficialRestrictedFormat {
    name: string;
    restricted: string[];
    restrictedFrom?: string;
    restrictedUpTo?: string;
    restrictedExceptions?: string[];
}

export interface OfficialRestrictedVersion {
    version: string;
    issuer: string;
    cardSet: string;
    code: string;
    date: string;
    formats: OfficialRestrictedFormat[];
    bannedCards: string[];
    default?: boolean;
}
