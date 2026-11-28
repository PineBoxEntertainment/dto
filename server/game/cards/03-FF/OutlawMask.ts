import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import DudeCard = require('../../dudecard.js');

class OutlawMask extends GoodsCard {
    static code = "05024";
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.parent instanceof DudeCard && this.parent.isInTownSquare() && this.parent.isWanted(),
            effect: ability.effects.dynamicInfluence(() => this.parent instanceof DudeCard ? this.parent.bounty : 0)
        });
    }
}


export = OutlawMask;
