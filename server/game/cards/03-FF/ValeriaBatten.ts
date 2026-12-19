import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ValeriaBatten extends DudeCard {
    static code = '05006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.canPerformSkillUsing('huckster', card => card.hasAllOfKeywords(['gadget', 'mystical']))
        });
    }
}
export = ValeriaBatten;
