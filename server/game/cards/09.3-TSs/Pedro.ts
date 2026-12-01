import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class Pedro extends GoodsCard {
    static code = '17013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: [
                ability.effects.modifyValue(-3),
                ability.effects.cannotBeMovedViaCardEffects('opponent')
            ]
        });
    }
}
export = Pedro;
