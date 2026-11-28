export interface RankedCard {
    value: number;
    suit?: string;
    uuid?: string;
    type?: string;
}

export interface PokerCard extends RankedCard {
    code: string;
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
    tiebreaker?: number[];
    tiebreakerHighCards?: {card: RankedCard | undefined; value: number}[];
    allHands?: HandRank[];
    cards?: (RankedCard | undefined)[];
}
