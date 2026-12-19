import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class VictorNinesDeBore extends DudeCard {
    static code = '23011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.dynamicSkillRating('huckster', () => this.getAbomsBonus())
        });
    }
    getAbomsBonus() {
        const abomsBonus = this.game.getDudesAtLocation(this.gamelocation, dude => dude.hasKeyword('abomination')).length;
        return abomsBonus > 4 ? 4 : abomsBonus;
    }
}
export = VictorNinesDeBore;
