import type { MovementProperties } from '../types/movementActions.js';


import GameAction = require('./GameAction.js');

class RemoveFromPosse extends GameAction<MovementProperties> {
    constructor() {
        super('removeFromPosse');
    }

    canChangeGameState({ card, context }: MovementProperties) {
        return (
            card.game.shootout &&
            card.getType() === 'dude' &&
            ['outfit', 'play area'].some(location => location === card.location) &&
            card.allowGameAction('removeFromPosse', context)
        );
    }

    createEvent({ card, context }: MovementProperties) {
        if(!card.game.shootout) { throw new TypeError('Leaving a posse requires a shootout'); }
        return this.event('onDudeLeftPosse', { card, shootout: card.game.shootout, context }, event => {
            event.shootout.removeFromPosse(event.card);
        });
    }
}

export = new RemoveFromPosse();
