import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class CookesNightcap extends DeedCard {
    static code = '10023';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => !this.controller.equals(this.owner),
            match: this,
            effect: [
                ability.effects.setControl(2)
            ]
        });
    }
}
export = CookesNightcap;
