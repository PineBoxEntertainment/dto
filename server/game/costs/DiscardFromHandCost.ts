import type { CostCard, CardCostContext } from '../types/cardCosts.js';
class DiscardFromHandCost {
    name: 'discardFromHand';
    constructor() {
        this.name = 'discardFromHand';
    }

    isEligible(card: CostCard) {
        return card.location === 'hand';
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.player.discardCards(cards);
    }
}

export = DiscardFromHandCost;
