import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');

class DrBabcocksOffice extends DeedCard {
    static code = '26032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onCardDiscarded'>>({
            title: 'Dr. Babcock\'s Office',
            triggerBefore: true,
            when: {
                onCardDiscarded: event => event.card.getType() === 'dude' &&
                    event.originalLocation === 'play area' &&
                    event.card.controller === this.controller &&
                    event.isCasualty
            },
            cost: ability.costs.bootSelf(),
            handler: context => {
                const saveEventHandler = context.event.handler;
                context.replaceHandler(event => {
                    if(context.player.moveCardWithContext(event.card, 'hand', context)) {
                        this.game.addMessage('{0} uses {1}, returning {2} to hand instead of discarding them as a casualty.', context.player, this, context.event.card);
                    } else {
                        this.game.addMessage('{0} uses {1}, but an effect prevented {2} from returning to hand.', context.player, this, context.event.card);
                        saveEventHandler(event);
                    }
                });
            }
        });
    }
}

export = DrBabcocksOffice;
