import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ClementineLepp extends DudeCard {
    static code = '01045';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            condition: () => this.locationCard.hasKeyword('Saloon') && this.locationCard.owner.equals(this.controller),
            match: this,
            effect: [
                ability.effects.modifyInfluence(1),
                ability.effects.cannotBeCalledOut()
            ]
        });
    }
}
export = ClementineLepp;
