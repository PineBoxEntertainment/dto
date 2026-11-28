import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import DudeCard = require('../../dudecard.js');
class TinStar extends GoodsCard {
    static code = '01095';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: ability.effects.calloutCannotBeRefused(this, dude => dude instanceof DudeCard && dude.isWanted())
        });
    }
}
export = TinStar;
