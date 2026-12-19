import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard');
class MirandaClarke2 extends DudeCard {
    static code = '24082';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.control > 0,
            match: this,
            effect: ability.effects.modifyInfluence(1)
        });
        this.persistentEffect({
            condition: () => this.bounty >= 2,
            match: this,
            effect: ability.effects.modifyBullets(2)
        });
    }
}
export = MirandaClarke2;
