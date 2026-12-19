import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class WhiskeyFlask extends GoodsCard {
    static code = '01085';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Whiskey Flask',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.bootParent(),
                ability.costs.discardFromHand()
            ],
            message: context => {
                const attachedDude = requireDude(this.parent);
                return this.game.addMessage('{0} uses {1}\'s {2} to discard {3} from hand and draw a card', context.player, attachedDude, this, context.costs.discardFromHand);
            },
            handler: context => {
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = WhiskeyFlask;
