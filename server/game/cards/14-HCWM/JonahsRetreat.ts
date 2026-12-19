import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class JonahsRetreat extends DeedCard {
    static code = '22036';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            match: this,
            effect: ability.effects.productionToBeReceivedBy(() => this.controller)
        });
    }
}
export = JonahsRetreat;
