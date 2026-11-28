import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class BairdsBuildLoan extends DeedCard {
    static code = '03013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Play a Deed',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a deed',
                cardCondition: { location: 'hand', controller: 'current' },
                cardType: ['deed']
            },
            message: context => {
                this.game.addMessage('{0} uses {1} to build {2}, reducing it\'s cost by 2', context.player, this, context.target);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(2), context.player, chosenTarget);
            }
        });
    }
}
export = BairdsBuildLoan;
