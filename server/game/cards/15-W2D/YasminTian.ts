import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class YasminTian extends DudeCard {
    static code = '23001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Yasmin Tian',
            grifter: true,
            cost: ability.costs.bootSelf(),
            handler: context => {
                context.player.redrawFromHand(1, discardedCards => {
                    this.game.addMessage('{0} uses {1} to discard {2} and draw a card', context.player, this, discardedCards[0]);
                }, {
                    title: this.title
                }, context);
            }
        });
    }
}
export = YasminTian;
