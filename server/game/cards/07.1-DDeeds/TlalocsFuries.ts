import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class TlalocsFuries extends GoodsCard {
    static code = '11017';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { useMeleeEffect: true, providesBullets: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.dynamicBullets(() => this.getNumberOfTlalocs())
        });
        this.whileAttached({
            effect: [
                ability.effects.dynamicSkillRating('huckster', () => this.getNumberOfTlalocs()),
                ability.effects.dynamicSkillRating('blessed', () => this.getNumberOfTlalocs()),
                ability.effects.dynamicSkillRating('shaman', () => this.getNumberOfTlalocs()),
                ability.effects.dynamicSkillRating('mad scientist', () => this.getNumberOfTlalocs())
            ]
        });
    }
    getNumberOfTlalocs() {
        const tlalocs = this.game.filterCardsInPlay(card => card.code === '11017');
        return tlalocs.length;
    }
}
export = TlalocsFuries;
