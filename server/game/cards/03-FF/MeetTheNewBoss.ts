import { requireContext } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class MeetTheNewBoss extends ActionCard {
    static code = '05040';
    setupCardAbilities() {
        this.job({
            title: 'Meet The New Boss',
            playType: 'noon',
            target: 'townsquare',
            message: context => this.game.addMessage('{0} plays {1} to start a job marking Town Square', requireContext(context).player, this),
            onSuccess: (job, context) => {
                job.leader.modifyControl(1);
                job.leader.modifyInfluence(1);
                requireContext(context).source.actionPlacementLocation = 'dead pile';
                this.game.addMessage('{0}\'s leader of the job {1} permanently gets +1 influence and 1 CP', requireContext(context).player, job.leader);
            },
            onFail: (job, context) => {
                requireContext(context).source.actionPlacementLocation = 'dead pile';
            }
        });
    }
}
export = MeetTheNewBoss;
