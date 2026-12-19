import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AuntLouMarchbanks extends DudeCard {
    static code = '23008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.controller.equals(this.locationCard.owner),
            match: this,
            effect: ability.effects.setAsStud()
        });
    }
}
export = AuntLouMarchbanks;
