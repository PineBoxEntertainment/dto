import {getPaidCostCards} from '../types/cardCosts.js';
import type { CardCostContext, CardCostAction, CardCostName, CardCostResolution } from '../types/cardCosts.js';
class SelfCost<Context extends CardCostContext = CardCostContext> {
    action: CardCostAction<Context>;
    name: CardCostName;
    unpayAction: CardCostAction<Context> | undefined;

    constructor(action: CardCostAction<Context>, unpayAction?: CardCostAction<Context>) {
        this.action = action;
        this.unpayAction = unpayAction;
        this.name = `self${this.action.name}`;
    }

    canPay(context: Context) {
        return this.action.isEligible(context.source, context);
    }

    resolve(context: Context): CardCostResolution<Context['source']>;
    resolve(context: Context, result: CardCostResolution): CardCostResolution;
    resolve(context: Context, result: CardCostResolution = { resolved: false }) {
        context.addCost(this.name, context.source);

        result.resolved = true;
        result.value = context.source;
        return result;
    }

    pay(context: Context) {
        this.action.pay(getPaidCostCards(context, this.name), context);
    }

    canUnpay(context: Context) {
        return !!this.unpayAction && this.unpayAction.isEligible(context.source, context);
    }

    unpay(context: Context) {
        if(!this.unpayAction) {
            throw new TypeError('Self cost has no unpay action');
        }
        this.unpayAction.pay([context.source], context);
    }
}

export = SelfCost;
