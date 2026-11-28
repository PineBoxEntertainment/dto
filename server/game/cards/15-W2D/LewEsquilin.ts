import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class LewEsquilin extends DudeCard {
    static code = '23009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Lew Esquilin',
            grifter: true,
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.game.resolveGameAction(GameActions.search<typeof context>({
                    title: 'Select a card to put to hand',
                    match: {
                        condition: card => card.hasKeyword('abomination') ||
                            (card.hasKeyword('mystical') && !card.hasKeyword('unique') && card.getType() === 'goods')
                    },
                    topCards: 6,
                    location: ['draw deck'],
                    numToSelect: 1,
                    doNotShuffleDeck: true,
                    message: {
                        format: '{player} plays {source} and looks at top 6 cards of their deck'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} and looks at top 6 cards of their deck, but does not take any of them'
                    },
                    handler: (card, searchContext) => {
                        context.player.discardFromHand(1, discarded => {
                            if (context.player.moveCardWithContext(requireCard(card), 'hand', searchContext, true)) {
                                this.game.addMessage('{0} uses {1} and discard {2} from hand to put {3} in their hand', context.player, this, discarded, card);
                            }
                        }, {}, searchContext);
                    }
                }), context);
            }
        });
    }
}
export = LewEsquilin;
