import type { SelectableCard, SelectionContext, SelectionState, DefaultedSelectorProperties } from '../types/selectors.js';
import BaseCardSelector = require('./BaseCardSelector.js');

class ExactlyXCardSelector<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>> extends BaseCardSelector<Card, Context> {
    numCards: number;

    constructor(numCards: number, properties: DefaultedSelectorProperties<Card, Context>) {
        super(properties);

        this.numCards = numCards;
    }

    defaultActivePromptTitle() {
        return this.numCards === 1 ? 'Select a card' : `Select ${this.numCards} cards`;
    }

    hasEnoughSelected(selectedCards: Card[], _numPlayers?: number): boolean {
        return selectedCards.length === 0 && this.optional || selectedCards.length === this.numCards;
    }

    hasEnoughTargets(context: NonNullable<Context> & SelectionContext<Card>): boolean {
        const numMatchingCards = context.game.allCards.reduce((total, card) => {
            if(this.canTarget(card, context)) {
                return total + 1;
            }
            return total;
        }, 0);

        return this.optional || numMatchingCards >= this.numCards;
    }

    hasReachedLimit(selectedCards: Card[], _numPlayers?: number): boolean {
        return selectedCards.length >= this.numCards;
    }
}

export = ExactlyXCardSelector;
