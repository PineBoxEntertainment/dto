import type { CardActionProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class UnbootCard extends GameAction<CardActionProperties> {
    constructor() {
        super('unboot');
    }

    canChangeGameState({ card }: CardActionProperties) {
        return ['outfit', 'play area'].some(location => location === card.location) && card.booted;
    }

    createEvent({ card }: CardActionProperties) {
        return this.event('onCardUnbooted', { card }, event => {
            event.card.booted = false;
        });
    }
}

export = new UnbootCard();
