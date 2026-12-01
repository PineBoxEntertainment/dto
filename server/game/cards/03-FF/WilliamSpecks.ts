import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class WilliamSpecks extends DudeCard {
    static code = '05011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: William Specks',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select Deed or Gadget',
                cardCondition: {
                    location: 'hand',
                    controller: 'current',
                    condition: card => card.isGadget() ||
                        card.isOutOfTown() || card.hasKeyword('ranch')
                },
                cardType: ['deed', 'goods', 'dude']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                    playType: 'ability',
                    abilitySourceType: 'card',
                    reduceAmount: this.getSkillRating('mad scientist')
                }, () => {
                    this.game.addMessage('{0} uses {1} to put {2} into play', context.player, this, chosenTarget);
                }), context.player, chosenTarget);
            }
        });
    }
}
export = WilliamSpecks;
