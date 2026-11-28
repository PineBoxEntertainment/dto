import {cardCostAction, simultaneousCardCosts} from './CardCostGameActions.js';
import type { CostCard, CardCostContext } from '../types/cardCosts.js';
import UnbootCard = require('../GameActions/UnbootCard.js');

class UnbootCost {
    name: 'unboot';
    constructor() {
        this.name = 'unboot';
    }

    isEligible(card: CostCard) {
        return UnbootCard.allow({ card });
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.game.resolveGameAction(
            simultaneousCardCosts(
                cards.map(card => cardCostAction(UnbootCard, { card }))
            ), context
        );
    }
}

export = UnbootCost;
