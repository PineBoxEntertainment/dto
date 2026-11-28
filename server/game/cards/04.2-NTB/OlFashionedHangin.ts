import { requireDude, requireContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class OlFashionedHangin extends ActionCard {
    static code = '07020';
    setupCardAbilities() {
        this.job({
            title: 'Ol\' Fashioned Hangin\'',
            playType: 'noon',
            target: {
                activePromptTitle: 'Choose a wanted dude to hang',
                cardCondition: { location: 'play area', wanted: true, condition: card => isDudeCard(card) && (card.bounty >= 2) },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to lead a job to hang {2}', requireContext(context).player, this, context.target),
            onSuccess: (job, context) => {
                if (job.mark.location === 'play area') {
                    this.game.resolveGameAction(GameActions.aceCard({ card: requireDude(job.mark) }), context);
                }
                if (job.leader.location === 'play area') {
                    this.game.addMessage('{0}\'s hangman, {1}, gains 1 CP as a result of {2}', requireContext(context).player, job.leader, this);
                    job.leader.modifyControl(1);
                }
            }
        });
    }
}
export = OlFashionedHangin;
