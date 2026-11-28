import ActionCard = require('../../actioncard.js');
import { requireOpponent } from '../../types/cardScripts.js';
class BottomDealin extends ActionCard {
    static code = '01108';
    setupCardAbilities() {
        this.action({
            title: 'Bottom Dealin\'',
            playType: ['cheatin resolution'],
            message: context => this.game.addMessage('{0} uses {1} to discard {2}\'s cheatin\' hand and replace it with the top five cards of {0}\'s deck', context.player, this, context.player.getOpponent()),
            handler: context => {
                const opponent = requireOpponent(context.player);
                opponent.discardDrawHand();
                this.game.queueSimpleStep(() => {
                    context.player.drawDeckAction(5, card => opponent.moveCardWithContext(card, 'draw hand', context));
                    opponent.drawHandRevealed = true;
                    opponent.drawHandSelected = true;
                    opponent.determineHandResult('\'s hand has been bottom dealt to', true);
                });
            }
        });
    }
}
export = BottomDealin;
