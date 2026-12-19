import type { SelectableCard, SelectionContext, SelectionState, DefaultedSelectorProperties } from '../types/selectors.js';
import BaseCardSelector = require('./BaseCardSelector.js');

class SingleCardSelector<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>> extends BaseCardSelector<Card, Context> {
    numCards: number;

    constructor(properties: DefaultedSelectorProperties<Card, Context>) {
        super(properties);

        this.numCards = 1;
    }

    defaultActivePromptTitle() {
        return 'Select a card';
    }

    automaticFireOnSelect() {
        return true;
    }

    hasReachedLimit(selectedCards: Card[], _numPlayers?: number): boolean {
        return selectedCards.length >= this.numCards;
    }

    formatSelectParam(cards: Card[]): Card | undefined {
        return cards[0];
    }
}

export = SingleCardSelector;
