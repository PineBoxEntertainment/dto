import type Player = require('../player.js');
import type {EngineCardData} from './physicalCards.js';

export interface CardConstructor {
    new(owner: Player, cardData: EngineCardData): unknown;
}
export interface RegisteredCardConstructor extends CardConstructor {
    readonly code: string;
    readonly name: string;
}
// Unknown codes are absent. The legacy empty-code placeholder is not a physical
// card, so construction results are narrowed by Deck before entering the engine.
export type CardRegistry = Partial<Record<string, RegisteredCardConstructor>>;

export function isRegisteredCardConstructor(value: unknown): value is RegisteredCardConstructor {
    // CommonJS scripts share this constructor ABI. Validate export metadata here;
    // Deck validates the actual instance, and registry tests exercise every script.
    return typeof value === 'function' && 'code' in value && typeof value.code === 'string';
}
