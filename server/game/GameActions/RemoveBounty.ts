import type { BountyProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class RemoveBounty extends GameAction<BountyProperties> {
    constructor() {
        super('removeBounty');
    }

    canChangeGameState({ card }: BountyProperties) {
        return ['play area'].some(location => location === card.location) && card.bounty > 0;
    }

    createEvent({ card, options = { removeAll: false, amount: 1 } }: BountyProperties) {
        if(options.removeAll) {
            options.amount = 999;
        }
        return this.event('onCardBountyRemoved', { card, bounty: options.amount }, event => {
            event.card.decreaseBounty(event.bounty);
        });
    }
}

export = new RemoveBounty();
