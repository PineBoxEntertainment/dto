import {cardCostAction, simultaneousCardCosts} from './CardCostGameActions.js';
import type { CostCard, CardCostContext } from '../types/cardCosts.js';
import RemoveBounty = require('../GameActions/RemoveBounty.js');

class LowerBountyCost {
    name: 'lowerBounty';
    constructor() {
        this.name = 'lowerBounty';
    }

    isEligible(card: CostCard) {
        return RemoveBounty.allow({ card });
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.game.resolveGameAction(
            simultaneousCardCosts(
                cards.map(card => cardCostAction(RemoveBounty, { card }))
            ), context
        );
    }
}

export = LowerBountyCost;
