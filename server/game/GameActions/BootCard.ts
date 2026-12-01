import type { CardActionProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class BootCard extends GameAction<CardActionProperties> {
    constructor() {
        super('boot');
    }

    canChangeGameState({ card }: CardActionProperties) {
        return ['outfit', 'play area'].some(location => location === card.location) && !card.booted;
    }

    createEvent({ card, context }: CardActionProperties) {
        return this.event('onCardBooted', { card, context }, event => {
            event.card.booted = true;
        });
    }
}

export = new BootCard();
