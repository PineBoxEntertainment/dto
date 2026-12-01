import { requireContext, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');

class ScoutsRestRanch extends DeedCard {
    static code = '26033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Scouts Rest Ranch',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude with a horse to move home.',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card.hasAttachmentWithKeywords('horse')
                },
                cardType: 'dude'
            },
            message: context =>
                this.game.addMessage('{0} uses {1}, moving {2} home.', context.player, this, context.target),
            handler: context => {
                this.game.resolveGameAction(GameActions.moveDude({ card: requireDude(context.target), targetUuid: requireContext(this.controller.outfit).uuid }), context);
            }
        });
    }
}

export = ScoutsRestRanch;
