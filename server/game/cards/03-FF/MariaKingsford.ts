import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MariaKingsford extends DudeCard {
    static code = '05015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout,
            match: this,
            effect: ability.effects.addSkillKfBonus(skillName => {
                if (skillName === 'huckster') {
                    return this.bounty || 0;
                }
            }, this)
        });
    }
}
export = MariaKingsford;
