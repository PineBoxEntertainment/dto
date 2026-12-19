import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class Rapier extends GoodsCard {
    static code = '07015';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { useMeleeEffect: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: ability.effects.modifyValue(1)
        });
    }
}
export = Rapier;
