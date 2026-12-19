import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ShiLongPeng extends DudeCard {
    static code = '17001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.canPerformTechniqueUsing('blessed')
        });
    }
}
export = ShiLongPeng;
