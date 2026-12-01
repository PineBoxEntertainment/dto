import range = require('lodash.range');

import BaseStep = require('../gamesteps/basestep.js');
import type {XCostContext} from '../types/cardCosts.js';

class XValuePrompt<Context extends XCostContext = XCostContext> extends BaseStep<undefined> {
    title: string;
    min: number;
    max: number;
    context: Context;
    reduction: number;
    constructor(min: number, max: number, context: Context, reduction = 0, title = 'Select value of X') {
        super(undefined);
        this.title = title;
        this.min = min;
        this.max = max;
        this.context = context;
        this.reduction = reduction;
    }

    continue() {
        if(this.min > this.max) {
            this.resolveCost(this.max);
            return;
        }

        const rangeArray = range(this.min, this.max + 1).reverse();

        const buttons = rangeArray.map(xValue => {
            return { text: xValue.toString(), method: 'resolveCost', arg: xValue };
        });

        this.context.game.promptWithMenu(this.context.player, this, {
            activePrompt: {
                menuTitle: this.title,
                buttons: buttons
            },
            source: this.context.source
        });
    }

    resolveCost(_player: unknown, xValue?: number) {
        this.context.xValue = xValue;
        this.context.grCost = Math.max(Number(xValue) - this.reduction, 0);

        return true;
    }
}

export = XValuePrompt;
