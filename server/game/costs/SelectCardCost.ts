import {getPaidCostCards} from '../types/cardCosts.js';
import type { CardCostContext, CardCostAction, CardCostResolution, CardCostPromptProperties, CostCard } from '../types/cardCosts.js';
import type BaseCardSelector = require('../CardSelectors/BaseCardSelector.js');
import CardSelector = require('../CardSelector.js');

class SelectCardCost<Context extends CardCostContext = CardCostContext> {
    action: CardCostAction<Context>;
    selector: BaseCardSelector<CostCard, Context> & {numCards?: number};
    activePromptTitle: string | undefined;
    proceedOnCancel: boolean | undefined;
    selectedAsArray: CostCard[];

    constructor(action: CardCostAction<Context>, promptProperties: CardCostPromptProperties<Context>) {
        this.action = action;
        this.selector = this.createSelector(action, promptProperties);
        this.activePromptTitle = promptProperties.activePromptTitle;
        this.proceedOnCancel = promptProperties.optional;
        this.selectedAsArray = [];
    }

    createSelector(action: CardCostAction<Context>, properties: CardCostPromptProperties<Context>) {
        const condition = (card: CostCard, context: Context) => {
            return card.controller.equals(context.player) && !!action.isEligible(card, context) && properties.cardCondition(card, context);
        };

        const fullProperties = Object.assign({ }, properties, { cardCondition: condition });

        return CardSelector.for<CostCard, Context>(fullProperties);
    }

    canPay(context: Context) {
        return this.selector.hasEnoughTargets(context);
    }

    resolve(context: Context): CardCostResolution<boolean>;
    resolve(context: Context, result: CardCostResolution): CardCostResolution;
    resolve(context: Context, result: CardCostResolution = { resolved: false }) {
        context.game.promptForSelect(context.player, {
            activePromptTitle: this.activePromptTitle,
            context: context,
            selector: this.selector,
            source: context.source,
            onSelect: (player, cards) => {
                context.addCost(this.action.name, cards);
                result.value = true;
                result.resolved = true;

                return true;
            },
            onCancel: () => {
                result.value = this.proceedOnCancel;
                result.resolved = true;
            }
        });

        return result;
    }

    pay(context: Context) {
        const selected = getPaidCostCards(context, this.action.name);
        this.selectedAsArray = Array.isArray(selected) ? selected : [selected];
        this.action.pay(this.selectedAsArray, context);
    }

    unpay(context: Context) {
        if(this.action.unpay) {
            this.action.unpay(this.selectedAsArray, context);
        }
    }
}

export = SelectCardCost;
