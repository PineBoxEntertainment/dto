import type { Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import type { IMonkManager } from 'monk';
import type { DatabaseId, UserFullDetails, UserWireDetails } from './user.js';
import type { DeckData } from './deck.js';
import type { CardData, EventData, PackData } from './cards.js';
import type { BanlistData, EventDocument, NewsData } from './services.js';
import type EventService = require('../services/EventService.js');

export interface ApiOptions { db: IMonkManager }
export interface ApiReply {
    success?: boolean;
    message?: string;
    user?: UserWireDetails | UserFullDetails;
    token?: string;
    refreshToken?: { id: DatabaseId; username: string; token: string };
    requireActivation?: boolean;
    tokens?: { id: DatabaseId; ip?: string; lastUsed?: Date | string }[];
    blockList?: string[];
    username?: string;
    linkedAccounts?: string[];
    deck?: DeckData;
    decks?: DeckData[];
    deckId?: DatabaseId;
    cards?: Record<string, CardData>;
    packs?: PackData[];
    restrictedList?: EventData[];
    events?: EventData[];
    event?: EventDocument | Awaited<ReturnType<EventService['update']>>;
    eventId?: DatabaseId;
    news?: NewsData[];
    newsItem?: NewsData;
    id?: DatabaseId;
    text?: string;
    banlist?: BanlistData[];
    entry?: BanlistData;
    tokenId?: DatabaseId;
}

export type HttpRequest = Request<ParamsDictionary, ApiReply, unknown>;
export type HttpResponse = Response<ApiReply>;
export type AuthenticatedRequest = HttpRequest & { user: UserWireDetails };

declare global {
    namespace Express {
        interface User extends UserWireDetails {}
    }
}
