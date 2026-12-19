import type {CostChoiceContext, ResolvableCost, CardCostResolution} from '../types/cardCosts.js';
class ChooseCost<Context extends CostChoiceContext = CostChoiceContext> {
    choices: {text: string; cost: ResolvableCost<Context>}[];
    declare chosenCost?: ResolvableCost<Context>;
    declare context?: Context;
    declare result?: CardCostResolution;
    constructor(choices: Record<string, ResolvableCost<Context>>) {
        this.choices = Object.entries(choices).map(([text, cost]) => {
            return { cost, text };
        });
    }

    canPay(context: Context) {
        return this.choices.some(choice => choice.cost.canPay(context));
    }

    resolve(context: Context, result: CardCostResolution = { resolved: false }) {
        const payableCosts = this.choices.filter(choice => choice.cost.canPay(context));
        const payableCostsSize = payableCosts.length;

        if(payableCostsSize === 0) {
            result.value = false;
            result.resolved = true;
            return result;
        }

        if(payableCostsSize === 1) {
            this.chosenCost = payableCosts[0].cost;
            return this.resolveCost(this.chosenCost, context, result);
        }

        this.context = context;
        this.result = result;

        context.game.promptWithMenu(context.player, this, {
            activePrompt: {
                menuTitle: 'Choose cost to pay',
                buttons: payableCosts.map(choice => {
                    return { text: choice.text, arg: choice.text, method: 'chooseCost' };
                })
            },
            source: context.source
        });

        return result;
    }

    chooseCost(_player: unknown, choiceText: string) {
        const choice = this.choices.find(choice => choice.text === choiceText);
        if(!choice || !this.context || !this.result) {
            throw new TypeError('Cost choice is not initialized or is unknown');
        }
        this.chosenCost = choice.cost;
        this.resolveCost(this.chosenCost, this.context, this.result);
        return true;
    }

    resolveCost(cost: ResolvableCost<Context>, context: Context, result: CardCostResolution) {
        if(cost.resolve) {
            return cost.resolve(context, result);
        }

        result.resolved = true;
        result.value = cost.canPay(context);
        return result;
    }

    pay(context: Context) {
        if(!this.chosenCost) {
            throw new TypeError('No cost has been chosen');
        }
        this.chosenCost.pay(context);
    }
}

export = ChooseCost;
