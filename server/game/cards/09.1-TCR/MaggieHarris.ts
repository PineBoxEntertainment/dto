import { requireContext, requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class MaggieHarris extends DudeCard {
    static code = '15005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Maggie Harris',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: 'currentHome',
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, jobContext) => {
                const context = requireContext(jobContext);
                this.game.resolveGameAction(GameActions.search({
                    title: 'Select a horse for Maggie to catch',
                    match: { keyword: 'Horse', type: 'goods' },
                    location: ['discard pile'],
                    numToSelect: 1,
                    message: {
                        format: '{player} plays {source} and searches their discard pile to put {searchTarget} into play'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} and searches their discard pile, but does not find a horse'
                    },
                    handler: card => {
                        this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(1), context.player, requireCard(card));
                    }
                }), context);
            }
        });
    }
}
export = MaggieHarris;
