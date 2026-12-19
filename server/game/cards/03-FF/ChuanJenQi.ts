import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ChuanJenQi extends DudeCard {
    static code = '05012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords('horse'),
            match: this,
            effect: ability.effects.modifyInfluence(1)
        });
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords('gadget'),
            match: this,
            effect: ability.effects.modifyBullets(2)
        });
    }
}
export = ChuanJenQi;
