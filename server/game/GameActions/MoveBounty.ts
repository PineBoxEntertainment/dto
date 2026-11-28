import type { BountyTransferProperties } from '../types/gameActions.js';
import AddBounty = require('./AddBounty.js');
import GameAction = require('./GameAction.js');
import RemoveBounty = require('./RemoveBounty.js');

class MoveBounty extends GameAction<BountyTransferProperties> {
    constructor() {
        super('moveBounty');
    }

    canChangeGameState({ from, to, amount = 1 }: BountyTransferProperties) {
        return (
            amount > 0 &&
            from.bounty > 0 &&
            ['play area'].some(location => location === from.location) &&
            ['play area'].some(location => location === to.location)
        );
    }

    createEvent({ from, to, amount = 1 }: BountyTransferProperties) {
        const appliedBounty = Math.min(from.bounty, amount);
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
