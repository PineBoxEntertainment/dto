import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class HunterProtections extends DeedCard {
    static code = '04013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Hunter Protections',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => isDudeCard(card) &&
                    card.control <= 0 &&
                    card.locationCard === this)
            ],
            message: context => this.game.addMessage('{0} uses {1} to protect {2} who boots, gets 2 bounty and 1 permanent CP', context.player, this, requireDude(context.costs.boot)),
            handler: context => {
                this.game.resolveGameAction(GameActions.addBounty({ card: requireDude(context.costs.boot), amount: 2 }), context);
                requireDude(context.costs.boot).modifyControl(1);
            }
        });
    }
}
export = HunterProtections;
