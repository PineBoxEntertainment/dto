import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class YagnsMechanicalSkeleton extends GoodsCard {
    static code = '13015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: [
                ability.effects.addKeyword('Gadget'),
                ability.effects.modifyValue(3),
                ability.effects.cannotBeBooted('opponent'),
                ability.effects.cannotBeMoved('opponent')
            ]
        });
    }
}
export = YagnsMechanicalSkeleton;
