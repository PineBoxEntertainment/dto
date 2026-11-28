import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class BioChargedNeutralizer extends GoodsCard {
    static code = '05026';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { providesStudBonus: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.cannotBeTraded(),
                ability.effects.cannotBeAffected('opponent', context => context.ability && context.ability.isCardAbility())
            ]
        });
    }
}
export = BioChargedNeutralizer;
