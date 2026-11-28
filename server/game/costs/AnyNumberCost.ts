import XValuePrompt = require('./XValuePrompt.js');
import type {XCostContext, ResolvableCost, CardCostResolution} from '../types/cardCosts.js';

class AnyNumberCost<Context extends XCostContext = XCostContext> {
    innerCost: ResolvableCost<Context> & {resolve(context: Context, result: CardCostResolution): CardCostResolution};
    maxFunc: (context: Context) => number;
    constructor(properties: {cost: AnyNumberCost<Context>['innerCost']; max: (context: Context) => number}) {
        this.innerCost = properties.cost;
        this.maxFunc = properties.max;
    }

    canPay(context: Context) {
        return this.innerCost.canPay(context);
    }

    resolve(context: Context, result: CardCostResolution = { resolved: false }) {
        const max = this.maxFunc(context);

        context.game.queueStep(new XValuePrompt(1, max, context));
        this.innerCost.resolve(context, result);

        return result;
    }

    pay(context: Context) {
        this.innerCost.pay(context);
    }
}

export = AnyNumberCost;
