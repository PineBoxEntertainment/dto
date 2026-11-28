import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class SilasAims extends DudeCard {
    static code = '01043';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isWanted(),
            match: this,
            effect: ability.effects.dynamicBullets(() => this.bounty)
        });
    }
}
export = SilasAims;
