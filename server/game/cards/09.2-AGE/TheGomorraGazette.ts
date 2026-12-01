import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class TheGomorraGazette extends DeedCard {
    static code = '16011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onCardBountyAdded'>>({
            title: 'Gain Ghost Rock',
            when: {
                onCardBountyAdded: event => event.card.controller !== this.controller
            },
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.controller.modifyGhostRock(Number(context.event.card.influence));
                this.game.addMessage('{0} uses {1} to gain {2} GR from {3}', context.player, this, context.event.card.influence, context.event.card);
            }
        });
    }
}
export = TheGomorraGazette;
