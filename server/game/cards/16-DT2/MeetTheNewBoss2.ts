import { requireContext, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard');
class MeetTheNewBoss2 extends ActionCard {
    static code = '24250';
    setupCardAbilities() {
        this.job({
            title: 'Meet The New Boss',
            playType: 'noon',
            target: 'townsquare',
            message: context => this.game.addMessage('{0} plays {1} to start a job marking Town Square', context.player, this),
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                if (job.leader.location !== 'play area') {
                    return true;
                }
                this.lastingEffect(requireAbility(context), ability => ({
                    until: {
                        onCardAbilityResolved: event => event.ability === context.ability
                    },
                    match: this,
                    effect: ability.effects.setActionPlacementLocation(null)
                }));
                job.leader.modifyControl(1);
                this.game.promptForYesNo(context.player, {
                    title: `Do you want to ace this card to give ${job.leader.title} +1 influence?`,
                    onYes: player => {
                        job.leader.modifyInfluence(1);
                        this.game.addMessage('{0} aces {1} to give {2} permanent +1 CP and permanent +1 influence', player, this, job.leader);
                        player.moveCard(this, 'dead pile');
                    },
                    onNo: player => {
                        this.game.addMessage('{0} uses {1} to give {2} permanent +1 CP', player, this, job.leader);
                        player.moveCard(this, 'discard pile');
                    },
                    source: this
                });
            }
        });
    }
}
export = MeetTheNewBoss2;
