import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class JoseMorales extends DudeCard {
    static code = '03008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.isParticipating(),
            match: this,
            effect: ability.effects.dynamicSkillRating('huckster', () => this.bullets)
        });
    }
}
export = JoseMorales;
