import type { MovementOptions, MovementProperties } from '../types/movementActions.js';

import GameAction = require('./GameAction.js');
import AddBounty = require('./AddBounty.js');
import Constants = require('../Constants/index.js');
const { BountyType } = Constants;

class JoinPosse extends GameAction<MovementProperties> {
    constructor() {
        super('joinPosse');
    }

    canChangeGameState({ card, options = {} }: MovementProperties) {
        const params = this.getDefaultOptions(options);
        return (
            card.game.shootout &&
            card.getType() === 'dude' &&
            ['outfit', 'play area'].some(location => location === card.location) &&
            (params.isCardEffect || !params.moveToPosse || card.requirementsToJoinPosse(params.allowBooted).canJoin)
        );
    }

    createEvent({ card, options = {}, context }: MovementProperties) {
        const params = this.getDefaultOptions(options);
        params.context = context;
        if(!card.game.shootout) {
            throw new TypeError('Joining a posse requires a shootout');
        }
        if(card.game.shootout.isJob() && !params.needToBoot && !params.isCardEffect) {
            params.needToBoot = card.requirementsToJoinPosse(params.allowBooted).needToBoot;
        }
        const toLeaderPosse = card.controller.equals(card.game.shootout.leaderPlayer);
        card.game.raiseEvent('onDudeJoiningPosse', { card, leaderPosse: toLeaderPosse, options: params });

        return this.event('_DO_NOT_USE_', { card, leaderPosse: toLeaderPosse, options: params }, event => {
            let bootingReq = 'not-needed';
            const shootout = event.card.game.shootout;
            if(!shootout) {
                throw new TypeError('Joining a posse requires a shootout');
            }
            if(shootout.isJob() && event.options.needToBoot && !event.card.canJoinWithoutBooting()) {
                if(event.card.allowGameAction('boot', context, options)) {
                    bootingReq = 'do-boot';
                } else {
                    bootingReq = 'not-met';
                }
            }
            if(bootingReq === 'not-needed' || bootingReq === 'do-boot') {
                shootout.addToPosse(event.card);
                if(bootingReq === 'do-boot') {
                    event.card.controller.bootCard(event.card);
                }
                if(event.options.moveToPosse) {
                    if(!event.card.moveToShootoutLocation(event.options)) {
                        shootout.removeFromPosse(event.card);
                        return;
                    }
                }
                if(!event.options.doNotPutBounty && shootout.isBreakinAndEnterin(event.card)) {
                    event.thenAttachEvent(AddBounty.createEvent({ card: event.card, reason: BountyType.breaking }));
                }
                event.card.game.raiseEvent('onDudeJoinedPosse', { card: event.card, leaderPosse: event.leaderPosse, options: event.options });
            }
        });
    }

    getDefaultOptions(options: MovementOptions = {}): MovementOptions {
        const defaultOptions: MovementOptions = {
            isCardEffect: options.isCardEffect || options.isCardEffect === false ? options.isCardEffect : true,
            moveToPosse: options.moveToPosse || options.moveToPosse === false ? options.moveToPosse : true,
            needToBoot: options.needToBoot || options.needToBoot === false ? options.needToBoot : false,
            allowBooted: options.allowBooted || options.allowBooted === false ? options.allowBooted : true
        };
        return Object.assign(options, defaultOptions);
    }
}

export = new JoinPosse();
