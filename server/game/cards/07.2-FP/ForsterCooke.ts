import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard');
class ForsterCooke extends DudeCard {
    static code = '12002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            condition: () => this.locationCard.hasOneOfKeywords(['Saloon', 'Casino']),
            match: card => isDudeCard(card) && !this.equals(card),
            effect: [
                ability.effects.modifyBullets(1),
                ability.effects.modifyValue(1)
            ]
        });
    }
}
export = ForsterCooke;
