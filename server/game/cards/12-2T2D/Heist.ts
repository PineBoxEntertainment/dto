import { requireContext, requireDude, requireCard } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Heist extends ActionCard {
    static code = '20052';
    setupCardAbilities() {
        this.job({
            title: 'Heist',
            playType: 'noon',
            target: {
                activePromptTitle: 'Mark an in-town deed',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => !card.isOutOfTown()
                },
                cardType: ['deed']
            },
            posseCondition: (job, posseSelection) => Number(job.leader.bullets) + posseSelection.reduce((agg, dude) => agg + Number(requireDude(dude).bullets), 0) >= 3,
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} starts a job {1} marking {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext), mark = requireCard(job.mark);
                context.player.modifyGhostRock(Number(mark.production));
                this.game.addMessage('{0} uses {1} to gain production of {2} ({3})', context.player, this, job.mark, mark.production);
                if (job.leader.location === 'play area') {
                    if (job.mark.owner !== this.controller) {
                        this.game.resolveGameAction(GameActions.unbootCard({ card: job.leader }), context).thenExecute(() => {
                            this.game.addMessage('{0} unboots dude {1} (leader of job {2})', context.player, job.leader, this);
                        });
                    }
                    this.game.resolveGameAction(GameActions.addBounty({ card: job.leader, amount: 2 }), context).thenExecute(() => {
                        this.game.addMessage('{0} adds 2 bounty to dude {1} (leader of job {2})', context.player, job.leader, this);
                    });
                }
            }
        });
    }
}
export = Heist;
