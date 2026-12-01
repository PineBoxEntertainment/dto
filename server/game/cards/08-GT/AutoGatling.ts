import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class AutoGatling extends GoodsCard {
    static code = '14022';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction(card => card.controller === this.controller &&
            (card.getType() === 'deed' || card.getType() === 'outfit'));
        this.persistentEffect({
            condition: () => this.game.shootout && this.parent && this.parent === this.game.getShootoutLocationCard(),
            match: this.owner,
            effect: ability.effects.modifyPosseStudBonus(2)
        });
        this.persistentEffect({
            condition: () => this.parent,
            match: card => isDudeCard(card) &&
                !card.controller.equals(this.owner) &&
                !card.booted &&
                this.parent?.equals(card.locationCard),
            effect: [ability.effects.modifyInfluence(-1)]
        });
    }
}
export = AutoGatling;
