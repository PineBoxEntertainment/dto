import type { CasualtyProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class DecreaseCasualties extends GameAction<CasualtyProperties> {
    constructor() {
        super('decreaseCasualties');
    }

    canChangeGameState({ player, context }: CasualtyProperties) {
        return !!player.game.shootout &&
            !player.cannotDecreaseCasualties(context);
    }

    createEvent({ player, amount = 999, context }: CasualtyProperties) {
        return this.event('onPlayerCasualtiesDecreased', { player, amount, context }, event => {
            event.player.modifyCasualties(-event.amount);
        });
    }
}

export = new DecreaseCasualties();
