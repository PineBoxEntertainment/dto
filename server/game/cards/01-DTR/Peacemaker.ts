import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class Peacemaker extends GoodsCard {
    static code = '01083';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: [
                ability.effects.cannotBeSetToDrawByShootout('opponent'),
                ability.effects.cannotDecreaseBulletsByShootout('opponent')
            ]
        });
    }
}
export = Peacemaker;
