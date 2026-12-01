import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class FirstBaptistChurch extends DeedCard {
    static code = '01059';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: player => player === this.controller,
            effect: ability.effects.modifyHandSize(1)
        });
    }
}
export = FirstBaptistChurch;
