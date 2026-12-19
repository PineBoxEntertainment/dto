import type { DatabaseId } from './user.js';
import Factions = require('../game/Constants/Factions.js');
import PhaseNames = require('../game/Constants/PhaseNames.js');
import PlayingTypes = require('../game/Constants/PlayingTypes.js');
import ShootoutStatuses = require('../game/Constants/ShootoutStatuses.js');

export type Faction = typeof Factions[keyof typeof Factions];
export type PhaseName = typeof PhaseNames[keyof typeof PhaseNames];
export type PlayingType = typeof PlayingTypes[keyof typeof PlayingTypes];
export type ShootoutStatus = typeof ShootoutStatuses[keyof typeof ShootoutStatuses];
export type CardType = 'outfit' | 'dude' | 'deed' | 'goods' | 'spell' | 'action' | 'joker' | 'legend';

// Database/JSON card data, not a mutable engine card. Legacy numeric fields may
// be null, and cards belonging to several gangs use arrays of gang identifiers.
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

export interface RestrictedListData {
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
}

// A game without a configured event uses only { _id: 'none' }.
export interface EventData extends Partial<RestrictedListData> {
    _id: DatabaseId;
    useDefaultRestrictedList?: boolean;
}
