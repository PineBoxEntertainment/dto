import type { PlayerActionProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class Shuffle extends GameAction<PlayerActionProperties> {
    constructor() {
        super('shuffle');
    }

    canChangeGameState({ player }: PlayerActionProperties) {
        return player.drawDeck.length > 0;
    }

    createEvent({ player }: PlayerActionProperties) {
        return this.event('onDeckShuffled', { player }, event => {
            event.player.shuffleDrawDeck();
        });
    }
}

export = new Shuffle();
