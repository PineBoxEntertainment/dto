import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class WalterJameson extends DudeCard {
    static code = '24091';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.location === 'play area' && this.locationCard &&
                !this.controller.equals(this.locationCard.owner) && this.isAtDeed(),
            match: this,
            effect: ability.effects.modifyInfluence(1)
        });
    }
}
export = WalterJameson;
