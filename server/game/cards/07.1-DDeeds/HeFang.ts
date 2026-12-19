import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class HeFang extends DudeCard {
    static code = '11005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: He Fang',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose abomination',
                cardCondition: {
                    location: 'hand',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.hasKeyword('abomination') && !card.isGadget())
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                    playType: 'ability',
                    abilitySourceType: 'card',
                    reduceAmount: 2,
                    targetLocationUuid: this.gamelocation
                }, () => {
                    this.game.addMessage('{0} uses {1} to put {2} into play', context.player, this, chosenTarget);
                }), context.player, chosenTarget);
            }
        });
    }
}
export = HeFang;
