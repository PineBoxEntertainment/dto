import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');

class WeiXu extends DudeCard {
    static code = '18010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isParticipating(),
            match: this,
            effect: [
                ability.effects.modifyInfluence(2),
                ability.effects.modifyValue(5)
            ]
        });
    }
}


export = WeiXu;
