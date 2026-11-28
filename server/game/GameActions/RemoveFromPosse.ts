import type { MovementProperties } from '../types/movementActions.js';

import type {ActionContext} from '../types/gameActions.js';
import type DudeCard = require('../dudecard.js');
import type Shootout = require('../gamesteps/shootout.js');
import type Event = require('../event.js');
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

    createEvent({ card, context }: MovementProperties): Event<{card: DudeCard; shootout: Shootout; context: ActionContext | undefined}> & {card: DudeCard; shootout: Shootout; context: ActionContext | undefined} {
        if(!card.game.shootout) {
            throw new TypeError('Leaving a posse requires a shootout');
        }
        return this.event('onDudeLeftPosse', { card, shootout: card.game.shootout, context }, event => {
            event.shootout.removeFromPosse(event.card);
        });
    }
}

export = new RemoveFromPosse();
