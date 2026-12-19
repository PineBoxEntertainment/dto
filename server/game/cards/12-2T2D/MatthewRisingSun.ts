import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MatthewRisingSun extends DudeCard {
    static code = '20011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.canPerformSkillUsing('kung fu', card => card.hasAllOfKeywords(['spirit', 'totem']))
        });
    }
}
export = MatthewRisingSun;
