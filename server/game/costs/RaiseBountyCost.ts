import {cardCostAction, simultaneousCardCosts} from './CardCostGameActions.js';
import type { CostCard, CardCostContext } from '../types/cardCosts.js';
import AddBounty = require('../GameActions/AddBounty.js');

class RaiseBountyCost {
    name: 'raiseBounty';
    constructor() {
        this.name = 'raiseBounty';
    }

    isEligible(card: CostCard) {
        return AddBounty.allow({ card });
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.game.resolveGameAction(
            simultaneousCardCosts(
                cards.map(card => cardCostAction(AddBounty, { card }))
            ), context
        );
    }
}

export = RaiseBountyCost;
