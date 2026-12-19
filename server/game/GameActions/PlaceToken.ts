import type { TokenProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class PlaceToken extends GameAction<TokenProperties> {
    constructor() {
        super('placeToken');
    }

    canChangeGameState({ card, amount = 1 }: TokenProperties) {
        return card.location === 'play area' && amount > 0;
    }

    createEvent({ card, token, amount = 1 }: TokenProperties) {
        return this.event('onTokenPlaced', { card, token, amount }, event => {
            event.card.modifyToken(event.token, event.amount);
        });
    }
}

export = new PlaceToken();
