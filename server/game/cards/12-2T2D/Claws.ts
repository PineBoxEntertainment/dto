import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class Claws extends GoodsCard {
    static code = '20039';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { useMeleeEffect: true, providesStudBonus: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction({ keyword: ['harrowed', 'abomination'] });
        this.persistentEffect({
            match: this,
            effect: ability.effects.cannotBeAffected('opponent', context => context.ability && context.ability.isCardAbility())
        });
    }
}
export = Claws;
