import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class LongweiFu extends DudeCard {
    static code = '09007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.isAtHome(),
            match: this.controller,
            effect: ability.effects.modifyPosseStudBonus(1)
        });
    }
}
export = LongweiFu;
