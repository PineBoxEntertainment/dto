import type { CardActionProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class AddToHand extends GameAction<CardActionProperties> {
    constructor() {
        super('addToHand');
    }

    canChangeGameState({ card }: CardActionProperties) {
        return card.location !== 'hand';
    }

    createEvent({ card }: CardActionProperties) {
        return this.event('onCardAddedToHand', { card }, event => {
            event.card.owner.placeCardInPile({ card: event.card, location: 'hand' });
        });
    }
}

export = new AddToHand();
