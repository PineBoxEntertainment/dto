import type { DeckStatus } from '../../contracts/data';

export function deckStatusLabel(status: Partial<DeckStatus>) {
    if(!status.basicRules) {
        return 'Invalid';
    }
    if(!status.noBannedCards) {
        return 'Banned';
    }
    if(!status.restrictedRules || !status.noUnreleasedCards) {
        return 'Casual';
    }

    return 'Legal';
}

export function cardSetLabel(cardSet: string | undefined) {
    switch(cardSet) {
        case 'new':
            return 'Weird West';
        case 'original':
            return 'Old Timer (Legacy)';
    }

    return 'Unknown';
}
