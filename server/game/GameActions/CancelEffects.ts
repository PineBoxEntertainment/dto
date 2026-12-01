import type { CancelProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class CancelEffects extends GameAction<CancelProperties> {
    constructor() {
        super('cancelEffects');
    }

    canChangeGameState() {
        return true;
    }

    createEvent({ event }: CancelProperties) {
        return this.event('onEffectsCanceled', { canceledEvent: event }, event => {
            event.canceledEvent.cancel();
        });
    }
}

export = new CancelEffects();
