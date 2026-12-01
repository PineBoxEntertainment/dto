import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import { requireDude } from '../../types/cardScripts.js';
class JudgeHarrySomerset extends DudeCard {
    static code = '01016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Judge Harry Somerset',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose wanted dude to hang',
                cardCondition: { location: 'play area', controller: 'opponent', wanted: true },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to lead a job to hang {2}', context.player, this, context.target),
            onSuccess: (job, context) => {
                this.game.resolveGameAction(GameActions.aceCard({ card: requireDude(job.mark) }), context);
            }
        });
    }
}
export = JudgeHarrySomerset;
