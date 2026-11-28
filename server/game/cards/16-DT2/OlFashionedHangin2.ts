import { requireContext, requireCard, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard');
import GameActions = require('../../GameActions');
class OlFashionedHangin2 extends ActionCard {
    static code = '24227';
    setupCardAbilities() {
        this.job({
            title: 'Ol\' Fashioned Hangin\'',
            playType: 'noon',
            target: {
                activePromptTitle: 'Choose a wanted dude to hang',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    wanted: true,
                    condition: card => isDudeCard(card) && (card.bounty >= 2)
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to lead a job to hang {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                if (job.mark.location === 'play area') {
                    this.game.resolveGameAction(GameActions.aceCard({ card: requireCard(job.mark) }), context);
                }
                if (job.leader.location === 'play area') {
                    this.game.addMessage('{0}\'s hangman, {1}, gains 1 CP as a result of {2}', context.player, job.leader, this);
                    job.leader.modifyControl(1);
                }
            }
        });
    }
}
export = OlFashionedHangin2;
