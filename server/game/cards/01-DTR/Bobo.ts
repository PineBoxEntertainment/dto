import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class Bobo extends DudeCard {
    static code = '01007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => !!this.getHighestHucksterSkillRating(),
            match: this,
            effect: ability.effects.dynamicBullets(() => this.getHighestHucksterSkillRating())
        });
    }
    getHighestHucksterSkillRating() {
        return this.game.getDudesInPlay().reduce((highestHucksterSkillRating, dude) => {
            const skillRating = dude.getSkillRating('huckster') || 0;
            return Math.max(highestHucksterSkillRating, skillRating);
        }, 0);
    }
}
export = Bobo;
