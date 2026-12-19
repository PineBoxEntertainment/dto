import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class CattleMarket extends DeedCard {
    static code = '01068';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.findCardsInPlay(card => !card.equals(this) &&
                card.getType() === 'deed' &&
                card.hasKeyword('Ranch')).length > 0,
            match: this,
            effect: [
                ability.effects.modifyControl(1)
            ]
        });
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => isDudeCard(card) && this.equals({ uuid: Reflect.get(card.locationCard, 'uuid') }),
            effect: [
                ability.effects.modifyValue(3)
            ]
        });
    }
}
export = CattleMarket;
