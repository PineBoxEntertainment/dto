import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class LaneHealey extends DudeCard {
    static code = '01030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachment(attachment => attachment.hasKeyword('Horse')),
            match: this,
            effect: [
                ability.effects.modifyBullets(2)
            ]
        });
    }
}
export = LaneHealey;
