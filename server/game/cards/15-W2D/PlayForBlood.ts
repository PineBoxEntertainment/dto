import { findOpponent } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class PlayForBlood extends ActionCard {
    static code = '23051';
    setupCardAbilities() {
        this.action({
            title: 'Resolution: Increase rank if tied',
            playType: ['resolution'],
            ifCondition: context => context.player.getTotalRank() === findOpponent(context.player)?.getTotalRank(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it does not have any effect because players\' hand ranks are not tied', context.player, this),
            handler: context => {
                if (context.player.modifyRank(1, context)) {
                    this.game.addMessage('{0} uses {1} to increase their hand rank by 1', context.player, this);
                }
            }
        });
        this.action({
            title: 'Noon: Draw and discard a card',
            playType: ['noon'],
            handler: context => {
                context.player.drawCardsToHand(1, context);
                context.player.discardFromHand(1, discarded => this.game.addMessage('{0} uses {1} to draw a card and discard {2}', context.player, this, discarded), { source: this }, context);
            }
        });
    }
}
export = PlayForBlood;
