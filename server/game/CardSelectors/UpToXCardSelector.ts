import type { SelectableCard, SelectionContext, SelectionState, DefaultedSelectorProperties } from '../types/selectors.js';
import BaseCardSelector = require('./BaseCardSelector.js');

class UpToXCardSelector<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>> extends BaseCardSelector<Card, Context> {
    numCards: number;

    constructor(numCards: number, properties: DefaultedSelectorProperties<Card, Context>) {
        super(properties);

        this.numCards = numCards;
    }

    defaultActivePromptTitle() {
        return this.numCards === 1 ? 'Select a card' : `Select ${this.numCards} cards`;
    }

    hasReachedLimit(selectedCards: Card[], _numPlayers?: number): boolean {
        return selectedCards.length >= this.numCards;
    }
}

export = UpToXCardSelector;
