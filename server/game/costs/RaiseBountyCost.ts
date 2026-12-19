import type {BountyCard} from '../types/gameActions.js';
import {cardCostAction, simultaneousCardCosts} from './CardCostGameActions.js';
import type { CostCard, CardCostContext } from '../types/cardCosts.js';
import AddBounty = require('../GameActions/AddBounty.js');

class RaiseBountyCost {
    name: 'raiseBounty';
    constructor() {
        this.name = 'raiseBounty';
    }

    isEligible(card: CostCard) {
        if(!this.isBountyCard(card)) {
            return false;
        }
        return AddBounty.allow({ card });
    }

    private isBountyCard(card: CostCard): card is CostCard & BountyCard {
        return 'bounty' in card && 'increaseBounty' in card && 'decreaseBounty' in card && typeof card.bounty === 'number' && typeof card.increaseBounty === 'function' && typeof card.decreaseBounty === 'function';
    }

    private requireBountyCard(card: CostCard) {
        if(!this.isBountyCard(card)) {
            throw new TypeError('A bounty cost requires a bounty-bearing card');
        }
        return card;
    }

    pay(cards: CostCard[], context: CardCostContext) {
        context.game.resolveGameAction(
            simultaneousCardCosts(
                cards.map(card => cardCostAction(AddBounty, { card: this.requireBountyCard(card) }))
            ), context
        );
    }
}

export = RaiseBountyCost;
