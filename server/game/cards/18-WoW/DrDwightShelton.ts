import { requireAbility, requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class DrDwightShelton extends DudeCard {
    static code = '26008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Dr. Dwight Shelton',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.locationCard.hasKeyword('ranch'),
            target: {
                activePromptTitle: 'Choose a horse from your discard pile.',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'discard pile',
                    controller: 'current',
                    condition: card => card.hasKeyword('horse') && !card.hasKeyword('gadget')
                }
            },
            handler: context => {
                context.player.moveCardWithContext(requireCard(context.target), 'hand', context);
                requireAbility(context).selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a card to discard.',
                    waitingPromptTitle: 'Waiting for opponent select a card to discard.',
                    cardCondition: card => card.location === 'hand',
                    onSelect: (player, card) => {
                        this.game.resolveGameAction(GameActions.discardCard({ card: requireCard(card) }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1}, taking {2} from their discard pile and discarding {3}.',
                                player, this, context.target, card
                            );
                        });
                        return true;
                    }
                });
            }
        });
    }
}

export = DrDwightShelton;
