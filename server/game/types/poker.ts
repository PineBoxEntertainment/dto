export interface RankedCard {
    value: import('./physicalCards.js').NumericStat;
    suit?: string;
    uuid?: string;
    type?: string;
}

export interface PokerCard extends RankedCard {
    code: string;
    title?: string;
    getType(): string;
}

export interface HandRank {
    rank?: number;
    rankName?: string;
    rankShortName?: string;
    jokerMod?: number;
    specialJoker?: PokerCard;
    cheatin?: boolean;
    jokersUsed?: number;
    tiebreaker?: import('./physicalCards.js').NumericStat[];
    tiebreakerHighCards?: {card: RankedCard | undefined; value: import('./physicalCards.js').NumericStat}[];
    allHands?: HandRank[];
    cards?: (RankedCard | undefined)[];
}
