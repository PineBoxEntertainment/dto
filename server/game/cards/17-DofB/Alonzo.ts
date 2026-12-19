import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class Alonzo extends DudeCard {
    static code = '25011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Draw a card',
            playType: ['noon'],
            cost: ability.costs.discardFromPlay(card => card.parent === this && card.isHex()),
            message: context => this.game.addMessage('{0} uses {1} and discards {2} to draw a card', context.player, this, context.costs.discardFromPlay),
            handler: context => {
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = Alonzo;
