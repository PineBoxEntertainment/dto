import type { SelectableCard, SelectionContext, SelectionState, DefaultedSelectorProperties, StatLimits } from '../types/selectors.js';
import BaseCardSelector = require('./BaseCardSelector.js');

class MaxStatCardSelector<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>> extends BaseCardSelector<Card, Context> {
    cardStat: (card: Card) => number;
    maxStat: () => number;

    constructor(properties: DefaultedSelectorProperties<Card, Context> & StatLimits<Card>) {
        super(properties);

        this.cardStat = properties.cardStat;
        this.maxStat = properties.maxStat;
    }

    canTarget(card: Card, context: Context, selectedCards?: Card[]): boolean | null | undefined {
        return super.canTarget(card, context, selectedCards) && this.cardStat(card) <= this.maxStat();
    }

    wouldExceedLimit(selectedCards: Card[], card: Card): boolean {
        const currentStatSum = selectedCards.reduce((sum, c) => sum + this.cardStat(c), 0);

        return this.cardStat(card) + currentStatSum > this.maxStat();
    }

    hasReachedLimit(selectedCards: Card[], _numPlayers?: number): boolean {
        const currentStatSum = selectedCards.reduce((sum, c) => sum + this.cardStat(c), 0);
        return currentStatSum >= this.maxStat();
    }
}

export = MaxStatCardSelector;
