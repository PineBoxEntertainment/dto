import { requireContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class ForcedQuarantine extends ActionCard {
    static code = '10039';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            location: 'play area',
            ignoreActionCosts: true,
            when: {
                onRoundEnded: () => !!this.parent
            },
            handler: context => {
                const quarantinedDude = requireDude(this.parent);
                this.game.resolveGameAction(GameActions.discardCard({ card: quarantinedDude }), context).thenExecute(() => {
                    this.game.addMessage('{0} discards {1} because they are in {2}', context.player, quarantinedDude, this);
                });
            }
        });
        this.job({
            title: 'Noon: Forced Quarantine',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Mark opposing dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (Number(card.influence) < Number(card.getPrintedStat('influence')) ||
                        Number(card.bullets) < Number(card.getPrintedStat('bullets')) ||
                        Number(card.value) < Number(card.getPrintedStat('value')))
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, jobContext) => {
                const context = requireContext(jobContext);
                this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(job.mark) }), context);
                context.player.attach(this, requireDude(job.mark), 'ability', () => {
                    this.game.addMessage('{0} uses {1} to attach it to {2}', context.player, this, job.mark);
                });
                if (job.leader.location === 'play area') {
                    this.game.addMessage('{0}\'s doctor {1}, gains 1 CP as a result of {2}', context.player, job.leader, this);
                    job.leader.modifyControl(1);
                }
            }
        });
    }
}
export = ForcedQuarantine;
