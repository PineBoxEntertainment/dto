import type {CardData} from '../../types/cards.js';
import type DrawCard = require('../drawcard.js');

export type NumericStat = number | null | undefined;
export type PrintedNumber = NumericStat | 'X' | '-';

// Deck fallbacks and reduced outfit/legend records do not contain every database
// field. Keep missing values visible instead of inventing printed statistics.
export interface EngineCardData extends Partial<Omit<CardData, 'cost'>> {
    cost?: PrintedNumber;
}

export type AttachmentHost = DrawCard & {canPerformSkillOn?(card: DrawCard): boolean};
export interface EngineDeckCardEntry {card: EngineCardData; count: number; starting?: number}
export interface EngineDeckData {
    outfit?: EngineCardData | null;
    legend?: EngineCardData | null;
    drawCards?: EngineDeckCardEntry[];
}

export function isDudeCard(card: DrawCard | import('../townsquarecard.js')): card is import('../dudecard.js') {
    return card.getType() === 'dude';
}
export function isDeedCard(card: DrawCard): card is import('../deedcard.js') {
    return card.getType() === 'deed';
}
