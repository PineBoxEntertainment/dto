import type { CardData, PackData } from '../types/cards.js';
import type { DeckData } from '../types/deck.js';

function record(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Local, versioned JSON retains its optional card fields. Check the required
// identity fields before giving that data to importers and the card registry.
export function cards(value: unknown): CardData[] {
    const cardTypes = ['outfit', 'dude', 'deed', 'goods', 'spell', 'action', 'joker', 'legend'];
    if(!Array.isArray(value) || !value.every((card: unknown) => record(card) &&
        typeof card.code === 'string' && typeof card.title === 'string' &&
        typeof card.type === 'string' && typeof card.type_code === 'string' && cardTypes.includes(card.type_code))) {
        throw new Error('Invalid card data');
    }
    return value as CardData[];
}

export function packs(value: unknown): PackData[] {
    if(!Array.isArray(value) || !value.every((pack: unknown) => record(pack) &&
        typeof pack.code === 'string' && typeof pack.name === 'string' &&
        (pack.isPt === undefined || typeof pack.isPt === 'boolean'))) {
        throw new Error('Invalid pack data');
    }
    return value as PackData[];
}

export function packFile(value: unknown): { code: string; cards: CardData[] } {
    if(!record(value) || typeof value.code !== 'string') {
        throw new Error('Invalid pack file');
    }
    return { code: value.code, cards: cards(value.cards) };
}

export function decks(value: unknown): DeckData[] {
    const reference = (card: unknown) => record(card) && typeof card.code === 'string';
    if(!Array.isArray(value) || !value.every((deck: unknown) => record(deck) &&
        typeof deck.name === 'string' && typeof deck.standaloneDeckId === 'string' && reference(deck.outfit) &&
        (deck.legend === undefined || deck.legend === null || reference(deck.legend)) &&
        Array.isArray(deck.drawCards) && deck.drawCards.every((entry: unknown) => record(entry) &&
            reference(entry.card) && typeof entry.count === 'number' && Number.isInteger(entry.count) && entry.count > 0 &&
            (entry.starting === undefined || entry.starting === 0 || entry.starting === 1)))) {
        throw new Error('Invalid standalone deck data');
    }
    return value as DeckData[];
}
