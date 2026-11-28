import type { CostCard, CardCostContext } from '../types/cardCosts.js';
class DiscardFromPlayCost {
    name: 'discardFromPlay';
    constructor() {
        this.name = 'discardFromPlay';
    }

    isEligible(card: CostCard) {
        return card.location === 'play area';
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.saveCostCardsInfo(cards);
        context.player.discardCards(cards);
    }
}

export = DiscardFromPlayCost;
