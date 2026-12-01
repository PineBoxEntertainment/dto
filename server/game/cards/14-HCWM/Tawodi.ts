import { requireContext, requireCard, requireBoardCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
import GameActions = require('../../GameActions/index.js');
class Tawodi extends DudeCard {
    static code = '22016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Tawodi',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: 'townsquare',
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                this.game.addMessage('{0} uses {1} to start a job marking {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                this.game.resolveGameAction(GameActions.search({
                    title: 'Select a dude or deed',
                    match: { type: ['dude', 'deed'] },
                    location: ['discard pile'],
                    numToSelect: 1,
                    message: {
                        format: '{player} plays {source} and searches their discard pile to put {searchTarget} into play'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} and searches their discard pile, but does not find a dude or deed'
                    },
                    handler: card => {
                        this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(2, 1), context.player, requireCard(card));
                    }
                }), context);
            }
        });
    }
}
export = Tawodi;
