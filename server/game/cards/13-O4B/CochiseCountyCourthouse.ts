import { requireContext, requireAbility, requireDude, requireBoardCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class CochiseCountyCourthouse extends DeedCard {
    static code = '21042';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Cochise County Courthouse',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: 'townsquare',
            posseCondition: (job, posseSelection) => Number(job.leader.bullets) + posseSelection.reduce((agg, dude) => agg + Number(requireDude(dude).bullets), 0) >= 4,
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                requireAbility(context).selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude to convict',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller !== context.player &&
                        Number(card.influence) <= context.player.getSpendableGhostRock()),
                    cardType: 'dude',
                    onSelect: (player, dude) => {
                        const selectedDude = requireDude(dude);
                        if (selectedDude.attachments.length > 0) {
                            player.bootCards(selectedDude.attachments, context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} to boot attachments on {2}', player, this, selectedDude);
                            });
                        }
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: selectedDude,
                            targetUuid: this.game.townsquare.uuid,
                            options: { needToBoot: true }
                        }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to move {2} to Town Square booted', player, this, selectedDude);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = CochiseCountyCourthouse;
