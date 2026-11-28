import type { CostCard, CardCostContext } from '../types/cardCosts.js';
class ReturnToHandCost {
    name: 'returnToHand';
    constructor() {
        this.name = 'returnToHand';
    }

    isEligible(card: CostCard) {
        return card.location === 'play area';
    }

    pay(cards: CostCard[], context: CardCostContext) {
        for(let card of cards) {
            context.player.returnCardToHand(card);
        }
    }
}

export = ReturnToHandCost;
