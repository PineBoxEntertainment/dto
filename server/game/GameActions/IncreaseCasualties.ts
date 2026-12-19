import type { CasualtyProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class IncreaseCasualties extends GameAction<CasualtyProperties> {
    constructor() {
        super('increaseCasualties');
    }

    canChangeGameState({ player, context }: CasualtyProperties) {
        return !!player.game.shootout &&
            !player.cannotIncreaseCasualties(context);
    }

    createEvent({ player, amount = 1, context }: CasualtyProperties) {
        return this.event('onPlayerCasualtiesIncreased', { player, amount, context }, event => {
            event.player.modifyCasualties(event.amount);
        });
    }
}

export = new IncreaseCasualties();
