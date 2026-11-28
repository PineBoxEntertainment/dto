import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class PoliteInquiries extends ActionCard {
    static code = '24213';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Polite Inquiries',
            playType: ['noon'],
            cost: ability.costs.boot(card => card.location === 'play area' &&
                card.controller === this.owner &&
                isDudeCard(card) &&
                !card.isAtHome()),
            handler: context => {
                if (!Number(requireDude(context.costs.boot).bullets)) {
                    return;
                }
                const numOfCards = Number(requireDude(context.costs.boot).bullets) > 4 ? 4 : Number(requireDude(context.costs.boot).bullets);
                if (numOfCards) {
                    context.player.drawCardsToHand(numOfCards, context);
                    context.player.discardFromHand(numOfCards, discardedCards => {
                        this.game.addMessage('{0} uses {1} to draw {2} cards, then discard {3} and to draw another card', context.player, this, numOfCards, discardedCards);
                    }, {
                        title: this.title
                    }, context);
                }
                else {
                    this.game.addMessage('{0} uses {1} to draw a card', context.player, this);
                }
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = PoliteInquiries;
