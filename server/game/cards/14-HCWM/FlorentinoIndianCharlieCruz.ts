import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class FlorentinoIndianCharlieCruz extends DudeCard {
    static code = '22024';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isWanted(),
            match: this,
            effect: ability.effects.dynamicValue(() => this.bounty)
        });
        this.persistentEffect({
            condition: () => this.bounty > 3,
            match: this,
            effect: ability.effects.cannotBeSetToDraw()
        });
    }
}
export = FlorentinoIndianCharlieCruz;
