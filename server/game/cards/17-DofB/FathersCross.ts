import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class FathersCross extends GoodsCard {
    static code = '25037';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => requireDude(this.parent).hasKeyword('blessed'),
            effect: [
                ability.effects.modifySkillRating('blessed', 1)
            ]
        });
    }
}
export = FathersCross;
