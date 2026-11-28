import { requireDude, requireContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class JudgeHarrySomersetExp1 extends DudeCard {
    static code = '07002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Judge Harry Somerset (Exp.1)',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose wanted dude to hang',
                cardCondition: { location: 'play area', controller: 'opponent', wanted: true },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to lead a job to hang {2} with some help from the Gunslinger', requireContext(context).player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const gunslinger = context.player.placeToken('Gunslinger', chosenTarget.gamelocation, { booted: true });
                this.game.resolveGameAction(GameActions.joinPosse({ card: gunslinger }), context);
            },
            onSuccess: (job, context) => {
                this.game.resolveGameAction(GameActions.discardCard({ card: requireDude(job.mark) }), context);
            }
        });
    }
}
export = JudgeHarrySomersetExp1;
