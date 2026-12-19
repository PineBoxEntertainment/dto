import type { CostCard, CardCostContext } from '../types/cardCosts.js';
class AceCost {
    name: 'ace';
    constructor() {
        this.name = 'ace';
    }

    isEligible(card: CostCard) {
        return card.location !== 'dead pile' && card.canBeAced();
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.player.aceCards(cards);
    }
}

export = AceCost;
