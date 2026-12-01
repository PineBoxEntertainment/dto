import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class FancyNewHat extends GoodsCard {
    static code = '06016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: ability.effects.cannotDecreaseInfluence('opponent', context => context.ability && context.ability.isCardAbility())
        });
    }
}
export = FancyNewHat;
