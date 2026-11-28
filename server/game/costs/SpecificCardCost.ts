import {getPaidCostCards} from '../types/cardCosts.js';
import type { CardCostContext, CardCostAction, CardCostName, CardCostResolution, CostCard } from '../types/cardCosts.js';
class SpecificCardCost<Context extends CardCostContext = CardCostContext> {
    action: CardCostAction<Context>;
    name: CardCostName;
    cardFunc: (context: Context) => CostCard;

    constructor(action: CardCostAction<Context>, cardFunc: (context: Context) => CostCard) {
        this.action = action;
        this.cardFunc = cardFunc;
        this.name = `specific${this.action.name}`;
    }

    canPay(context: Context) {
        const card = this.cardFunc(context);
        return this.action.isEligible(card, context);
    }

    resolve(context: Context): CardCostResolution<CostCard>;
    resolve(context: Context, result: CardCostResolution): CardCostResolution;
    resolve(context: Context, result: CardCostResolution = { resolved: false }) {
        const card = this.cardFunc(context);
        context.addCost(this.name, card);

        result.resolved = true;
        result.value = card;
        return result;
    }

    pay(context: Context) {
        this.action.pay(getPaidCostCards(context, this.name), context);
    }
}

export = SpecificCardCost;
