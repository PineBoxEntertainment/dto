import { requireContext, requireCard, requireDude, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Kidnappin2 extends ActionCard {
    static code = '24235';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Kidnappin\'',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Select dude to kidnap',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: 'dude'
            },
            posseCondition: (job, posseSelection) => Number(job.leader.bullets) + posseSelection.reduce((agg, dude) => agg + Number(requireDude(dude).bullets), 0) > Number(requireDude(job.mark).bullets),
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const eventHandler = (event: import('../../types/gameEvents.js').CardScriptEvent<'onDudeJoinedPosse'>) => {
                    if (this.game.shootout && requireShootout(this.game).belongsToLeaderPlayer(event.card)) {
                        this.game.resolveGameAction(GameActions.addBounty({ card: event.card }), context);
                    }
                };
                this.game.on('onDudeJoinedPosse', eventHandler);
                this.game.once('onShootoutPhaseFinished', () => {
                    this.game.removeListener('onDudeJoinedPosse', eventHandler);
                });
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                if (this.game.discardFromPlay([requireCard(job.mark)], () => true, { isCardEffect: true }, context)) {
                    this.game.addMessage('{0} discards {1} as a result of the {2}', context.player, job.mark, this);
                }
            }
        });
    }
}
export = Kidnappin2;
