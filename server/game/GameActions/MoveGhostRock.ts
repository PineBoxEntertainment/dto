import type { TransferProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');

class MoveGhostRock extends GameAction<TransferProperties> {
    constructor() {
        super('moveGhostRock');
    }

    canChangeGameState({ from, to, amount = 1 }: TransferProperties) {
        return (
            amount > 0 &&
            from.ghostrock > 0 &&
            ['play area'].includes(from.location) &&
            ['play area'].includes(to.location)
        );
    }

    createEvent({ from, to, amount = 1 }: TransferProperties) {
        let appliedGR = Math.min(from.ghostrock, amount);
        return this.event('onCardGhostRockMoved', { source: from, target: to, ghostrock: appliedGR }, event => {
            event.source.modifyGhostRock(-appliedGR);
            event.target.modifyGhostRock(appliedGR);
        });
    }
}

export = new MoveGhostRock();
