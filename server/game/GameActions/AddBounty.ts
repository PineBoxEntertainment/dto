import type { BountyProperties } from '../types/gameActions.js';
import Constants = require('../Constants/index.js');
const { BountyType } = Constants;
import GameAction = require('./GameAction.js');

class AddBounty extends GameAction<BountyProperties> {
    constructor() {
        super('addBounty');
    }

    canChangeGameState({ card }: BountyProperties) {
        return ['play area'].some(location => location === card.location) && card.getType() === 'dude';
    }

    createEvent({ card, amount = 1, maxAmount = 999, reason = BountyType.default }: BountyProperties) {
        return this.event('onCardBountyAdded', { card, bounty: amount, maxAmount, reason }, event => {
            event.card.increaseBounty(event.bounty, event.maxAmount);
        });
    }
}

export = new AddBounty();
