import { requireContext, requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class RecruitmentDrive extends ActionCard {
    static code = '01133';
    setupCardAbilities() {
        this.job({
            title: 'Recruitment Drive',
            playType: 'noon',
            target: 'townsquare',
            message: context => this.game.addMessage('{0} plays {1} marking {2}', context.player, this, context.target),
            onSuccess: (job, jobContext) => {
                const context = requireContext(jobContext);
                this.game.resolveGameAction(GameActions.search({
                    title: 'Select a dude or deed to put into play',
                    location: 'discard pile',
                    match: { condition: card => isDudeCard(card) || card.getType() === 'deed' },
                    player: context.player,
                    numToSelect: 1,
                    message: {
                        format: '{player} uses {source} and searches their discard pile to put {searchTarget} into play'
                    },
                    cancelMessage: {
                        format: '{player} uses {source} and searches their discard pile but finds nothing'
                    },
                    handler: card => {
                        this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(5), context.player, requireCard(card));
                    }
                }), context);
            }
        });
    }
}
export = RecruitmentDrive;
