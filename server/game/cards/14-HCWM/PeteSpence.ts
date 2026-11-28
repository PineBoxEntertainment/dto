import { requireContext, requireCard, requireDude, requireBoardCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class PeteSpence extends DudeCard {
    static code = '22026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Pete Spence',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Mark an in-town location',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => !card.isOutOfTown() && card.gamelocation !== this.gamelocation
                },
                cardType: ['location']
            },
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                this.game.resolveGameAction(GameActions.search({
                    title: 'Select an Attire or Non-Unique Weapon',
                    match: { condition: card => card.hasKeyword('attire') || (card.hasKeyword('weapon') && !card.isUnique()) },
                    location: ['discard pile'],
                    numToSelect: 1,
                    message: {
                        format: '{player} plays {source} and searches their discard pile to puts {searchTarget} into play'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} and searches their discard pile, but does not find an Attire or Non-Unique Weapon'
                    },
                    handler: selected => {
                        const card = requireCard(selected);
                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                            booted: true
                        }, () => {
                            if (card.hasKeyword('weapon') && !requireDude(card.parent).isWanted()) {
                                this.game.resolveGameAction(GameActions.addBounty({ card: requireDude(card.parent) }), context);
                                this.game.addMessage('{0}\'s bounty is raised by 1 from attaching {1}', card.parent, card);
                            }
                        }), context.player, card);
                    }
                }), context);
            }
        });
    }
}
export = PeteSpence;
