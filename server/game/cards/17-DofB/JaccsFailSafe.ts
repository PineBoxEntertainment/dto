import { requireContext, requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import GameActions = require('../../GameActions');
class JaccsFailSafe extends GoodsCard {
    static code = '25039';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.game.currentPhase === PhaseNames.Upkeep || this.game.currentPhase === PhaseNames.Production,
            effect: [
                ability.effects.modifyInfluence(2)
            ]
        });
        this.job({
            title: 'Ace Jacc to ace target',
            playType: 'noon',
            cost: ability.costs.bootParent(),
            target: {
                activePromptTitle: 'Select dude to blow up',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: 'dude'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                this.game.promptForYesNo(context.player, {
                    title: `Do you want to ace ${job.leader.title} to ace ${job.mark.title}?`,
                    onYes: player => {
                        this.game.resolveGameAction(GameActions.aceCard({ card: job.leader }), context).thenExecute(() => {
                            this.game.resolveGameAction(GameActions.aceCard({ card: requireCard(job.mark) }), context).thenExecute(() => {
                                this.game.addMessage('{0} used {1} and aced {2} to ace {3}', player, this, job.leader, job.mark);
                            });
                        });
                    },
                    onNo: player => {
                        this.game.addMessage('{0} used {1}, but decides not to ace {2} to ace {3}', player, this, job.leader, job.mark);
                    },
                    source: this
                });
            }
        });
    }
}
export = JaccsFailSafe;
