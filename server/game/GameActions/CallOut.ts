import type { MovementCard, CallOutProperties } from '../types/movementActions.js';


import type {EventPayloads} from '../types/events.js';
import type Event = require('../event.js');
import GameAction = require('./GameAction.js');

class CallOut extends GameAction<CallOutProperties> {
    constructor() {
        super('callout');
    }

    canChangeGameState({ caller, callee, isCardEffect = true }: CallOutProperties) {
        return ['outfit', 'play area'].some(location => location === caller.location) &&
            ['outfit', 'play area'].some(location => location === callee.location) &&
            this.passesLocationCondition(caller, callee) &&
            (isCardEffect || !caller.booted) &&
            callee.canBeCalledOut();
    }

    createEvent({ caller, callee, isCardEffect = true, canReject = true }: CallOutProperties): Event<EventPayloads<MovementCard>['onCardCallOutFinished']> & EventPayloads<MovementCard>['onCardCallOutFinished'] {
        return this.event('onCardCallOutFinished', { caller: caller, callee: callee, isCardEffect: isCardEffect, canReject: canReject }, event => {
            event.caller.callOut(event.callee, event.canReject);
        }).thenExecute(event => {
            if(event.caller.acceptedCallout) {
                event.caller.game.startShootout(event.caller, event.callee);
            }
        });
    }

    passesLocationCondition(caller: MovementCard, callee: MovementCard) {
        if(caller.gamelocation === callee.gamelocation) {
            return true;
        }
        if(caller.canCallOutAdjacent() && caller.isAdjacent(callee.gamelocation)) {
            return true;
        }
        return false;
    }
}

export = new CallOut();
