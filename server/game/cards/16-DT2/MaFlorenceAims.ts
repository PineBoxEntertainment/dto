import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MaFlorenceAims extends DudeCard {
    static code = '24084';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: this,
            effect: ability.effects.dynamicInfluence(() => this.bounty > 4 ? 4 : this.bounty)
        });
    }
}
export = MaFlorenceAims;
