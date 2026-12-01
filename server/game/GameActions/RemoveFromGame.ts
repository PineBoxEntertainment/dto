import type { RemoveProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class RemoveFromGame extends GameAction<RemoveProperties> {
    constructor() {
        super('removeFromGame');
    }

    canChangeGameState({ card }: RemoveProperties) {
        return card.location !== 'out of game';
    }

    createEvent({ card, player }: RemoveProperties) {
        player = player || card.controller;
        return this.event('onCardRemovedFromGame', { player, card }, event => {
            event.cardStateWhenRemoved = event.card.createSnapshot();
            event.player.moveCard(event.card, 'out of game', {});
        });
    }
}

export = new RemoveFromGame();
