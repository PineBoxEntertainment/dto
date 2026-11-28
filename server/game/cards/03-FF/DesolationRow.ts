import { requireContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class DesolationRow extends OutfitCard {
    static code = '05004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: card => isDudeCard(card) && card.bounty >= 4,
            effect: ability.effects.modifyControl(1)
        });
        this.job({
            title: 'Noon: Desolation Row',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: 'townsquare',
            message: context => this.game.addMessage('{0} plays {1} on {2}', requireContext(context).player, this, requireContext(context).target),
            onSuccess: (job, context) => {
                if (job.leader.isParticipating()) {
                    this.game.resolveGameAction(GameActions.addBounty({ card: job.leader, amount: 2 }), context);
                    const reward = Number(job.leader.bullets) > 4 ? 4 : Number(job.leader.bullets);
                    requireContext(context).player.modifyGhostRock(reward);
                    this.game.addMessage('{0} gives {1} 2 bounty and gains {2} GR as a result of {3} job', requireContext(context).player, job.leader, reward, this);
                }
            }
        });
    }
}
export = DesolationRow;
