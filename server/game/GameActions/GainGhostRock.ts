import type { AmountProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class GainGhostRock extends GameAction<AmountProperties> {
    constructor() {
        super('gainGhostRock');
    }

    canChangeGameState({ amount }: AmountProperties) {
        return amount > 0;
    }

    createEvent({ player, amount }: AmountProperties) {
        return this.event('onGhostRockGained', { player, amount }, event => {
            event.player.modifyGhostRock(event.amount);
        });
    }
}

export = new GainGhostRock();
