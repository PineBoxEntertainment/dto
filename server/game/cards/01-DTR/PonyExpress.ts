import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class PonyExpress extends DeedCard {
    static code = '01056';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Pony Express',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand()
            ],
            message: context => this.game.addMessage('{0} uses {1} to discard {2} from hand and draw a card', context.player, this, context.costs.discardFromHand),
            handler: context => {
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = PonyExpress;
