import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class FredAims extends DudeCard {
    static code = '01036';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isWanted(),
            match: this,
            effect: ability.effects.dynamicInfluence(() => this.bounty)
        });
    }
}
export = FredAims;
