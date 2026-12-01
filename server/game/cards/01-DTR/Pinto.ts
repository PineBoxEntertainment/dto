import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class Pinto extends GoodsCard {
    static code = '01090';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Pinto',
            playType: 'shootout:join',
            cost: ability.costs.bootSelf(),
            actionContext: { card: this.parent, gameAction: 'joinPosse' },
            message: context => {
                const attachedDude = requireDude(this.parent);
                return this.game.addMessage('{0} uses {1} with its rider {2} to join the posse', context.player, this, attachedDude);
            },
            handler: context => {
                const attachedDude = requireDude(this.parent);
                this.game.resolveGameAction(GameActions.joinPosse({ card: attachedDude }), context);
            }
        });
    }
}
export = Pinto;
