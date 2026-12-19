import { requireContext, requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
class TakahashiJinrai extends DudeCard {
    static code = '20022';
    setupCardAbilities() {
        this.job({
            title: 'Takahashi Jinrai',
            playType: 'noon',
            target: {
                activePromptTitle: 'Mark an in-town deed',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card instanceof DrawCard && card.owner === this.controller &&
                        !card.isOutOfTown() &&
                        Number(card.cost) - Number(card.production) >= 2
                },
                cardType: ['deed']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} marking {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, context) => {
                requireCard(job.mark).modifyProduction(1);
                this.game.addMessage('{0} increases production by 1 on {1} thanks to {2}\'s job', requireContext(context).player, job.mark, this);
            }
        });
    }
}
export = TakahashiJinrai;
