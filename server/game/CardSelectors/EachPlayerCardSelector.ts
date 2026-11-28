import type { SelectableCard, SelectionContext, SelectionState, DefaultedSelectorProperties } from '../types/selectors.js';
import BaseCardSelector = require('./BaseCardSelector.js');

class EachPlayerCardSelector<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>> extends BaseCardSelector<Card, Context> {
    numCardsPerPlayer: number;

    constructor(properties: DefaultedSelectorProperties<Card, Context>) {
        super(properties);
        this.numCardsPerPlayer = properties.numCards;
    }

    canTarget(card: Card, context: Context, selectedCards?: Card[]): boolean | null | undefined {
        return super.canTarget(card, context, selectedCards || []) && !this.isPlayerSatisfied(card, selectedCards || []);
    }

    isPlayerSatisfied(card: Card, selectedCards: Card[]): boolean {
        const count = selectedCards.filter(selectedCard => selectedCard.controller.equals(card.controller)).length;
        return count >= this.numCardsPerPlayer;
    }

    defaultActivePromptTitle() {
        return this.numCardsPerPlayer === 1 ? 'Select a card controlled by each player' :
            `Select ${this.numCardsPerPlayer} cards controlled by each player`;
    }

    hasEnoughSelected(selectedCards: Card[], numPlayers: number): boolean {
        return selectedCards.length === 0 && this.optional || selectedCards.length === (numPlayers * this.numCardsPerPlayer);
    }

    hasEnoughTargets(context: NonNullable<Context> & SelectionContext<Card>): boolean {
        return this.optional || context.game.getPlayers().every(player => {
            const playerCards = context.game.allCards.filter(card => card.controller.equals(player));
            const matchingCards = playerCards.filter(card => super.canTarget(card, context));
            return matchingCards.length >= this.numCardsPerPlayer;
        });
    }

    hasReachedLimit(selectedCards: Card[], numPlayers: number): boolean {
        return selectedCards.length >= (numPlayers * this.numCardsPerPlayer);
    }
}

export = EachPlayerCardSelector;
