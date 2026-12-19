import type { CostCard, CardCostContext } from '../types/cardCosts.js';
class RevealCost {
    name: 'reveal';
    constructor() {
        this.name = 'reveal';
    }

    isEligible(card: CostCard) {
        return card.location === 'hand';
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.game.addMessage('{0} reveals {1} from their hand', context.player, cards);
    }
}

export = RevealCost;
