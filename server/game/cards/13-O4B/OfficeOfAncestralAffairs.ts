import { requireDude, requireContext, requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class OfficeOfAncestralAffairs extends OutfitCard {
    static code = '21002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Office of Ancestral Affairs',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Mark an in-town deed',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card instanceof DrawCard && !card.isOutOfTown() && Number(card.control) < 2
                },
                cardType: ['deed']
            },
            posseCondition: (job, posseSelection) => Number(job.leader.bullets) + posseSelection.reduce((agg, dude) => agg + Number(requireDude(dude).bullets), 0) >= 3,
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext), mark = requireCard(job.mark);
                if(job.mark.location !== 'play area') {
                    return;
                }
                mark.modifyControl(1);
                if(job.jobUnopposed) {
                    this.game.resolveGameAction(GameActions.search({
                        title: 'Select a Totem',
                        match: { keyword: 'Totem', type: 'spell' },
                        location: ['discard pile'],
                        numToSelect: 1,
                        message: {
                            format: '{player} plays {source} and searches their discard pile to put {searchTarget} into play'
                        },
                        cancelMessage: {
                            format: '{player} plays {source} and searches their discard pile, but does not find a Totem'
                        },
                        handler: card => {
                            this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                                playType: 'ability',
                                abilitySourceType: 'card',
                                targetParent: mark,
                                ignoreTotemPlantingRequirements: true
                            }, () => {
                                this.game.addMessage('{0} uses {1} to plant {2} at job mark {3}', context.player, this, card, job.mark);
                            }), context.player, requireCard(card));
                        }
                    }), context);
                }
            }
        });
    }
}
export = OfficeOfAncestralAffairs;
