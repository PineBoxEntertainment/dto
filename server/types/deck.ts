import type { CardReference } from './cards.js';
import type { DatabaseId } from './user.js';

export interface DeckCardEntry {
    card: CardReference;
    count: number;
    starting?: number;
}

export interface RestrictedListValidation {
    name: string;
    valid: boolean;
    restrictedRules: boolean;
    noBannedCards: boolean;
    errors: string[];
    restrictedCards: CardReference[];
    bannedCards: CardReference[];
}

export interface DeckValidationStatus {
    basicRules: boolean;
    restrictedRules: boolean;
    noBannedCards: boolean;
    restrictedLists: RestrictedListValidation[];
    noUnreleasedCards: boolean;
    drawCount: number;
    extendedStatus?: string[];
}

export interface DeckData {
    _id?: DatabaseId;
    username?: string;
    name: string;
    outfit: CardReference;
    legend?: CardReference | null;
    drawCards: DeckCardEntry[];
    lastUpdated?: Date | string;
    standaloneDeckId?: string;
    selected?: boolean;
    status?: DeckValidationStatus;
}

export interface DeckWriteRequest {
    id?: DatabaseId;
    username: string;
    deckName: string;
    outfit: CardReference;
    legend?: CardReference | null;
    drawCards: DeckCardEntry[];
}
