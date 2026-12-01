import type {CardData} from '../../types/cards.js';
import type DrawCard = require('../drawcard.js');

export type NumericStat = number | null | undefined;
export type PrintedNumber = NumericStat | 'X' | '-';

// Deck fallbacks and reduced outfit/legend records do not contain every database
// field. Keep missing values visible instead of inventing printed statistics.
export interface EngineCardData extends Partial<Omit<CardData, 'cost'>> {
    cost?: PrintedNumber;
}

export type AttachmentHost = (DrawCard | import('../townsquarecard.js')) & {canPerformSkillOn?(card: DrawCard): boolean};
export interface EngineDeckCardEntry {card: EngineCardData; count: number; starting?: number}
export interface EngineDeckData {
    outfit?: EngineCardData | null;
    legend?: EngineCardData | null;
    drawCards?: EngineDeckCardEntry[];
}

export function isDudeCard(card: unknown): card is import('../dudecard.js') {
    if(!card || typeof card !== 'object') {
        return false;
    }
    const getType = Reflect.get(card, 'getType');
    return typeof getType === 'function' && Reflect.apply(getType, card, []) === 'dude';
}
export function isDeedCard(card: DrawCard): card is import('../deedcard.js') {
    return card.getType() === 'deed';
}
