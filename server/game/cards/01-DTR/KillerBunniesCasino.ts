import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class KillerBunniesCasino extends DeedCard {
    static code = '01065';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: player => player.equals(this.controller),
            effect: [
                ability.effects.modifyNightfallDiscard(1)
            ]
        });
    }
}
export = KillerBunniesCasino;
