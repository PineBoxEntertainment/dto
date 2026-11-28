import type { CostCard } from '../types/cardCosts.js';
class RemoveFromGameCost {
    name: 'removeFromGame';
    constructor() {
        this.name = 'removeFromGame';
    }

    isEligible(card: CostCard) {
        return card.location !== 'out of game';
    }

    pay(cards: CostCard[]) {
        for(const card of cards) {
            card.owner.moveCard(card, 'out of game');
        }
    }
}

export = RemoveFromGameCost;
