import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
import { requireDude } from '../../types/cardScripts.js';
class Kidnappin extends ActionCard {
    static code = '01123';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Kidnappin\'',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Select dude to kidnap',
                cardCondition: { location: 'play area', controller: 'any' },
                cardType: 'dude'
            },
            posseCondition: (job, posseSelection) => Number(job.leader.bullets) + posseSelection.reduce((agg, dude) => agg + Number(requireDude(dude).bullets), 0) > Number(requireDude(job.mark).bullets),
            message: context => this.game.addMessage('{0} plays {1} on {2}', context.player, this, context.target),
            handler: context => {
                this.game.once('onLeaderPosseFormed', event => event.shootout.actOnLeaderPosse(dude => this.game.resolveGameAction(GameActions.addBounty({ card: dude }), context)));
            },
            onSuccess: (job, context) => {
                if (this.game.discardFromPlay([requireDude(job.mark)], () => true, { isCardEffect: true }, context)) {
                    this.game.addMessage('{0} was discarded as a result of the {1}', job.mark, this);
                }
            }
        });
    }
}
export = Kidnappin;
