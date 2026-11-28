import type { CostCard, CardCostContext } from '../types/cardCosts.js';
class PutIntoPlayCost {
    name: 'putIntoPlay';
    constructor() {
        this.name = 'putIntoPlay';
    }

    isEligible(card: CostCard, context: CardCostContext) {
        return card.location !== 'play area' && context.player.canPutIntoPlay(card);
    }

    pay(cards: CostCard[], context: CardCostContext) {
        for(const card of cards) {
            context.player.putIntoPlay(card);
        }
    }
}

export = PutIntoPlayCost;
