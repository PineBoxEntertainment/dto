import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AnthonyShepherd extends DudeCard {
    static code = '25004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            // Add always-on condition if effect is state dependent so it will be 
            // rechecked after every event
            condition: () => this.controller.ghostrock === 0,
            match: this,
            effect: [
                ability.effects.setAsStud()
            ]
        });
    }
}
export = AnthonyShepherd;
