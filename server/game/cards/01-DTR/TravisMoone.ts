import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class TravisMoone extends DudeCard {
    static code = '01049';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Travis Moone',
            grifter: true,
            cost: [ability.costs.bootSelf()],
            message: context => this.game.addMessage('{0} uses {1} to shuffle their hand into their draw deck and draw a new hand', context.player, this),
            handler: context => {
                context.player.hand.forEach(card => {
                    context.player.moveCardWithContext(card, 'draw deck', context);
                });
                context.player.shuffleDrawDeck();
                context.player.drawCardsToHand(context.player.handSize, context);
            }
        });
    }
}
export = TravisMoone;
