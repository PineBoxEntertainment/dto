import type { MovementCard } from '../types/movementActions.js';
import type { ActionContext } from '../types/gameActions.js';
import type { MovementOptions, MoveProperties } from '../types/movementActions.js';

import GameAction = require('./GameAction.js');
import RemoveFromPosse = require('./RemoveFromPosse.js');

class MoveDude extends GameAction<MoveProperties> {
    constructor() {
        super('moveDude');
    }

    canChangeGameState({ card, targetUuid, options = {}, context }: MoveProperties) {
        const params = this.getDefaultOptions(options);
        return (
            card && card.getType() === 'dude' &&
            card.gamelocation !== targetUuid &&
            ['outfit', 'play area'].some(location => location === card.location) &&
            card.allowGameAction('moveDude', context, options) &&
            (!params.needToBoot || card.allowGameAction('boot', context, options) ||
            (params.toPosse && card.canJoinWithoutBooting())) &&
            (params.toPosse || !card.game.shootout || this.canLeaveShootout(card, context, options))
        );
    }

    createEvent({ card, targetUuid, options = {}, context }: MoveProperties) {
        const params = this.getDefaultOptions(options);
        params.originalLocation = card.gamelocation;
        params.context = context;
        return this.event('onDudeMoved', { card, target: targetUuid, options: params }, event => {
            event.card.controller.moveDude(event.card, event.target, event.options);
            if(event.card.game.shootout && event.card.isParticipating() && !event.options.isAfterJob &&
                event.options.originalLocation === event.card.game.shootout.shootoutLocation.uuid) {
                event.thenAttachEvent(RemoveFromPosse.createEvent({ card: event.card, context: event.options.context }));
            }
        });
    }

    getDefaultOptions(options: MovementOptions = {}): MovementOptions {
        const defaultOptions: MovementOptions = {
            isCardEffect: options.isCardEffect || options.isCardEffect === false ? options.isCardEffect : true,
            moveType: options.moveType || 'default',
            needToBoot: options.needToBoot || options.needToBoot === false ? options.needToBoot : false,
            allowBooted: options.allowBooted || options.allowBooted === false ? options.allowBooted : true,
            reason: options.reason || 'default'
        };
        if(defaultOptions.isCardEffect) {
            return Object.assign(options, defaultOptions);
        }
        return options;
    }

    canLeaveShootout(card: MovementCard, context: ActionContext | undefined, options: MovementOptions) {
        if(!card.isParticipating()) {
            return true;
        }
        return card.allowGameAction('removeFromPosse', context, options);
    }
}

export = new MoveDude();
