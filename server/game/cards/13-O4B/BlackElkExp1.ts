import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class BlackElkExp1 extends DudeCard {
    static code = '21017';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.locationCard.getType() === 'deed',
            match: this,
            effect: ability.effects.determineControlBySkill('shaman')
        });
    }
}
export = BlackElkExp1;
