import { requireContext, requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Ambush2 extends ActionCard {
    static code = '24222';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Ambush',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Choose an opposing dude to ambush',
                waitingPromptTitle: 'Waiting for opponent to choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude']
            },
            handler: (context) => {
                const chosenTarget = requireDude(context.target);
                if (!chosenTarget.isWanted()) {
                    this.game.once('onLeaderPosseFormed', event => event.shootout.actOnLeaderPosse(dude => this.game.resolveGameAction(GameActions.addBounty({ card: dude }), context)));
                    this.game.addMessage('{0}\'s posse all receive 1 bounty since {1} is not wanted', context.player, chosenTarget);
                }
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to lead an ambush against {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                if (job.mark.location === 'play area') {
                    this.game.resolveGameAction(GameActions.aceCard({ card: requireCard(job.mark) }), context).thenExecute(() => {
                        this.game.addMessage('{0} successfuly ambushed and aced {1}', context.player, job.mark);
                    });
                }
            }
        });
    }
}
export = Ambush2;
