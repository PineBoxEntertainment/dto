import { requireContext, requireCard, requireBoardCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class MaggieHarris2 extends DudeCard {
    static code = '24035';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Maggie Harris',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a location',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card.gamelocation !== this.gamelocation && !card.isOutOfTown()
                },
                cardType: ['location']
            },
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                return this.game.addMessage('{0} plays {1} on {2}.', context.player, this, chosenTarget);
            },
            onSuccess: (job, context) => {
                this.game.resolveGameAction(GameActions.search({
                    title: 'Choose a horse',
                    match: { keyword: 'Horse', type: 'goods' },
                    location: ['discard pile'],
                    numToSelect: 1,
                    message: {
                        format: '{player} plays {source} and searches their discard pile to put {searchTarget} into play'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} to search their discard pile, but does not find a horse'
                    },
                    handler: card => {
                        this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(1), requireContext(context).player, requireCard(card));
                    }
                }), context);
            }
        });
    }
}
export = MaggieHarris2;
