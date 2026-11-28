import DudeCard = require('../../server/game/dudecard.js');
import type DrawCard = require('../../server/game/drawcard.js');

export function defined<T>(value: T | null | undefined): T {
    if(value === null || value === undefined) {
        throw new Error('Required test fixture value is missing');
    }
    return value;
}
export function dude(card: DrawCard): DudeCard {
    if(!(card instanceof DudeCard)) {
        throw new Error(`Expected a dude fixture: ${card.title}`);
    }
    return card;
}
export function numeric(value: unknown): number {
    if(typeof value !== 'number') {
        throw new Error('Expected a numeric fixture statistic');
    }
    return value;
}
