import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class ThePharmacy extends DeedCard {
    static code = '01078';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'The Pharmacy',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to unboot',
                cardCondition: { location: 'play area', booted: true },
                cardType: ['dude'],
                gameAction: 'unboot'
            },
            message: context => this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = ThePharmacy;
