import type { TransferProperties } from '../types/gameActions.js';
import AddBounty = require('./AddBounty.js');
import GameAction = require('./GameAction.js');
import RemoveBounty = require('./RemoveBounty.js');

class MoveBounty extends GameAction<TransferProperties> {
    constructor() {
        super('moveBounty');
    }

    canChangeGameState({ from, to, amount = 1 }: TransferProperties) {
        return (
            amount > 0 &&
            from.bounty > 0 &&
            ['play area'].includes(from.location) &&
            ['play area'].includes(to.location)
        );
    }

    createEvent({ from, to, amount = 1 }: TransferProperties) {
        let appliedBounty = Math.min(from.bounty, amount);
        return this.event('onCardBountyMoved', { source: from, target: to, bounty: appliedBounty }, event => {
            event.thenAttachEvent(RemoveBounty.createEvent({ 
                card: event.source,
                amount: event.bounty
            }));
            event.thenAttachEvent(AddBounty.createEvent({ 
                card: event.target,
                amount: event.bounty
            }));
        });
    }
}

export = new MoveBounty();
