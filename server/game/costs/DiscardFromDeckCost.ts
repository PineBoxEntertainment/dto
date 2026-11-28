import DiscardCard = require('../GameActions/DiscardCard.js');
import {dynamicCardCostAction} from './CardCostGameActions.js';
import type {CardCostContext, CardCostResolution, CostCard} from '../types/cardCosts.js';

class DiscardFromDeckCost {
    canPay(context: CardCostContext) {
        return context.player.drawDeck.length > 0;
    }

    resolve(context: CardCostContext): CardCostResolution<CostCard | undefined>;
    resolve(context: CardCostContext, result: CardCostResolution): CardCostResolution;
    resolve(context: CardCostContext, result: CardCostResolution = { resolved: false }) {
        const topCard = context.player.drawDeck[0];

        context.addCost('discardFromDeck', topCard);

        result.resolved = true;
        result.value = topCard;
        return result;
    }

    pay(context: CardCostContext) {
        context.game.resolveGameAction(
            dynamicCardCostAction(DiscardCard, context => ({ card: context.player.drawDeck[0], options: {} })),
            context
        );
    }

    canUnpay() {
        return false;
    }

    unpay() {
    }
}

export = DiscardFromDeckCost;
