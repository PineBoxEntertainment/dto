import UnbootCard = require('../GameActions/UnbootCard.js');
import {cardCostAction, simultaneousCardCosts} from './CardCostGameActions.js';
import type { CostCard, CardCostContext } from '../types/cardCosts.js';
import BootCard = require('../GameActions/BootCard.js');

class BootCost {
    name: 'boot' | 'bootLeader';
    constructor(isBootLeader = false) {
        this.name = isBootLeader ? 'bootLeader' : 'boot';
    }

    isEligible(card: CostCard) {
        return BootCard.allow({ card });
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.game.resolveGameAction(
            simultaneousCardCosts(
                cards.map(card => cardCostAction(BootCard, { card }))
            ), context
        );
    }

    unpay(cards: CostCard[], context: CardCostContext) {
        context.game.resolveGameAction(
            simultaneousCardCosts(
                cards.map(card => cardCostAction(UnbootCard, { card }))
            ), context
        );
    }
}

export = BootCost;
