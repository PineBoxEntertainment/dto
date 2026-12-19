import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class CrystalPalace extends DeedCard {
    static code = '22034';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => isDudeCard(card) && card.hasKeyword('abomination') && this.equals(card.locationCard),
            effect: [
                ability.effects.modifyBullets(1),
                ability.effects.modifyInfluence(1)
            ]
        });
    }
}
export = CrystalPalace;
