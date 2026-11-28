import { findOpponent, requireContext, requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ObadiahAngstrom extends DudeCard {
    static code = '25006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'ObadiahAngstrom',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select deed for demolition',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card.owner === findOpponent(this.controller) &&
                        !card.isOutOfTown()
                },
                cardType: ['deed']
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                context.player.pull((pulledCard, pulledValue, pulledSuit) => {
                    if (['hearts', 'diams'].includes(pulledSuit.toLowerCase())) {
                        this.game.resolveGameAction(GameActions.discardCard({ card: requireCard(job.mark) }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} and pulls {2} to successfuly demolish {3} because pulled card was Red', context.player, this, pulledCard, job.mark);
                        });
                    }
                    else {
                        this.game.addMessage('{0} uses {1} and pulls {2}, but because pulled card was not Red, demolition of {3} fails', context.player, this, pulledCard, job.mark);
                    }
                });
            }
        });
    }
}
export = ObadiahAngstrom;
