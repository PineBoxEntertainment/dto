import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class GeneralStore extends DeedCard {
    static code = '01077';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'General Store',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a goods or spell to attach',
                cardCondition: { location: 'hand', condition: card => card.owner === this.controller },
                cardType: ['goods', 'spell']
            },
            message: context => {
                this.game.addMessage('{0} uses {1} to shop for {2}, reducing it\'s cost by 2', context.player, this, context.target);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(2), context.player, chosenTarget);
            }
        });
    }
}
export = GeneralStore;
