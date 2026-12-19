import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard');
class MirandaClarke extends DudeCard {
    static code = '12008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.control > 0,
            match: this,
            effect: ability.effects.modifyInfluence(2)
        });
        this.persistentEffect({
            condition: () => this.bounty >= 2,
            match: this,
            effect: ability.effects.modifyBullets(2)
        });
    }
}
export = MirandaClarke;
