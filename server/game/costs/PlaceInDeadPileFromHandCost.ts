import type { CostCard, CardCostContext } from '../types/cardCosts.js';
class PlaceInDeadPileFromHandCost {
    name: 'placeInDeadPileFromHand';
    constructor() {
        this.name = 'placeInDeadPileFromHand';
    }

    isEligible(card: CostCard) {
        return card.location === 'hand';
    }

    pay(cards: CostCard[], context: CardCostContext) {
        for(let card of cards) {
            context.player.moveCard(card, 'dead pile');
        }
    }
}

export = PlaceInDeadPileFromHandCost;
