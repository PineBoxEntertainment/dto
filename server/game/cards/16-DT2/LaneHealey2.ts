import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard');
class LaneHealey2 extends DudeCard {
    static code = '24033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachment(attachment => attachment.hasKeyword('Horse')),
            match: this,
            effect: [
                ability.effects.modifyBullets(2),
                ability.effects.modifyUpkeep(-1)
            ]
        });
    }
}
export = LaneHealey2;
