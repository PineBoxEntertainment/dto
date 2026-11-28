import type { ControlProperties } from '../types/movementActions.js';


import GameAction = require('./GameAction.js');

class TakeControl extends GameAction<ControlProperties> {
    constructor() {
        super('takeControl');
    }

    canChangeGameState({ player, card }: ControlProperties) {
        return player.canControl(card);
    }

    createEvent({ player, card, context }: ControlProperties) {
        return this.event('__PLACEHOLDER_EVENT__', { player, card }, event => {
            context.game.takeControl(event.player, event.card, context.source);
        });
    }
}

export = new TakeControl();
