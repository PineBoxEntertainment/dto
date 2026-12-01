import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class KarlOdett extends DudeCard {
    static code = '11008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.controller.cardsInPlay.every(card => card.getType() !== 'dude' || card.hasKeyword('abomination')),
            match: this,
            effect: ability.effects.modifyInfluence(3)
        });
    }
}
export = KarlOdett;
