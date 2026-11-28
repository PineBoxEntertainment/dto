import type { SelectableCard, SelectionContext } from '../types/selectors.js';
import BaseCardSelector = require('./BaseCardSelector.js');

class UnlimitedCardSelector<Card extends SelectableCard = SelectableCard, Context extends SelectionContext<Card> | undefined = SelectionContext<Card>> extends BaseCardSelector<Card, Context> {
    hasReachedLimit(_selectedCards: Card[], _numPlayers?: number): boolean {
        return false;
    }
}

export = UnlimitedCardSelector;
