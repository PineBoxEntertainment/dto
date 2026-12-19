import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class RattlerHideCoat extends GoodsCard {
    static code = '25038';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: [
                ability.effects.modifyValue(3)
            ]
        });
        this.whileAttached({
            condition: () => requireDude(this.parent).isAtDeed(),
            effect: [
                ability.effects.determineControlByBullets()
            ]
        });
    }
}
export = RattlerHideCoat;
