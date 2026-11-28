import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class YingSsiChiehTang extends DudeCard {
    static code = '20005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Ying-Ssi Chieh T\'ang',
            playType: ['resolution'],
            cost: ability.costs.payGhostRock(1, true),
            handler: context => {
                context.player.drawCardsToDrawHand(1, context).thenExecute(event => {
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Select a card to discard',
                        cardCondition: { location: 'draw hand', controller: 'current' },
                        onSelect: (player, card) => {
                            const selectedCard = requireCard(card);
                            this.game.resolveGameAction(GameActions.discardCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} to draw {2} to their draw hand and discard {2}', player, this, event.cards, selectedCard);
                                if (!event.cards.includes(selectedCard)) {
                                    player.determineHandResult('\'s hand has been changed to');
                                }
                            });
                            return true;
                        },
                        onCancel: player => {
                            if (player.drawHand.length > 5) {
                                return false;
                            }
                            return true;
                        },
                        context,
                        source: this
                    });
                });
            }
        });
    }
}
export = YingSsiChiehTang;
