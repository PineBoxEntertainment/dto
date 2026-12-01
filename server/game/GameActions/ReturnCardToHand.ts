import type { CardActionProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class ReturnCardToHand extends GameAction<CardActionProperties> {
    constructor() {
        super('returnToHand');
    }

    canChangeGameState({ card }: CardActionProperties) {
        return ['dead pile', 'discard pile', 'play area'].some(location => location === card.location);
    }

    createEvent({ card }: CardActionProperties) {
        const params = {
            card: card
        };
        return this.event('onCardReturnedToHand', params, event => {
            event.cardStateWhenReturned = card.createSnapshot();
            event.card.controller.moveCard(card, 'hand', {});
        });
    }
}

export = new ReturnCardToHand();
