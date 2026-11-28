import type { CostCard } from '../types/cardCosts.js';
class DiscardTokenCost {
    name: 'discardToken';
    token: string;
    amount: number;
    constructor(token: string, amount: number) {
        this.name = 'discardToken';
        this.token = token;
        this.amount = amount;
    }

    isEligible(card: CostCard) {
        return Number(card.tokens[this.token]) >= this.amount;
    }

    pay(cards: CostCard[]) {
        for(const card of cards) {
            card.modifyToken(this.token, -this.amount);
        }
    }
}

export = DiscardTokenCost;
