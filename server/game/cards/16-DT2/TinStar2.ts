import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class TinStar2 extends GoodsCard {
    static code = '24168';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: [
                ability.effects.addKeyword('Deputy'),
                ability.effects.calloutCannotBeRefused(this, dude => isDudeCard(dude) && dude.isWanted())
            ]
        });
    }
}
export = TinStar2;
