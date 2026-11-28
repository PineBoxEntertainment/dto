import { requireContext, requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class FranciscoRosales extends DudeCard {
    static code = '14004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Francisco Rosales',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: 'townsquare',
            message: context => this.game.addMessage('{0} uses {1} to mark town square for a job', context.player, this),
            onSuccess: (job, jobContext) => {
                const context = requireContext(jobContext);
                this.game.resolveGameAction(GameActions.search({
                    title: 'Select a horse or sidekick',
                    match: { keyword: ['Horse', 'sidekick'], type: ['goods', 'spell'] },
                    location: ['discard pile'],
                    numToSelect: 1,
                    message: {
                        format: '{player} plays {source} and searches their discard pile to put {searchTarget} into play'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} and searches their discard pile, but does not find a horse or sidekick'
                    },
                    handler: selectedCard => {
                        const card = requireCard(selectedCard);
                        this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(2), context.player, card);
                    }
                }), context);
            }
        });
    }
}
export = FranciscoRosales;
