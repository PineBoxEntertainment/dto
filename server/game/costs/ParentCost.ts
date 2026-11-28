import {getPaidCostCards} from '../types/cardCosts.js';
import type DrawCard = require('../drawcard.js');
function isPhysicalCard(card: unknown): card is DrawCard {
    return typeof card === 'object' && card !== null && 'attachments' in card && Array.isArray(card.attachments);
}
import type { CardCostContext, CardCostAction, CardCostName, CardCostResolution, CostCard } from '../types/cardCosts.js';
class ParentCost<Context extends CardCostContext = CardCostContext> {
    action: CardCostAction<Context>;
    name: CardCostName;

    constructor(action: CardCostAction<Context>) {
        this.action = action;
        this.name = `parent${this.action.name}`;
    }

    canPay(context: Context) {
        const parentToBoot = this.getParentToBoot(context);
        return !!parentToBoot && parentToBoot.controller.equals(context.source.controller) && this.action.isEligible(parentToBoot, context);
    }

    resolve(context: Context): CardCostResolution<CostCard | null | undefined>;
    resolve(context: Context, result: CardCostResolution): CardCostResolution;
    resolve(context: Context, result: CardCostResolution = { resolved: false }) {
        const parentToBoot = this.getParentToBoot(context);
        context.addCost(this.name, parentToBoot);

        result.resolved = true;
        result.value = parentToBoot;
        return result;
    }

    pay(context: Context) {
        this.action.pay(getPaidCostCards(context, this.name), context);
    }

    getParentToBoot(context: Context) {
        const parentToBoot = context.source.isTotem() ? context.source.locationCard : context.source.parent;
        return isPhysicalCard(parentToBoot) ? parentToBoot : context.source.parent;
    }
}

export = ParentCost;
