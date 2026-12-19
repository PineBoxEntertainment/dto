import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class IvorHawley extends DudeCard {
    static code = '01014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachment(attachment => attachment.getType() === 'spell' && attachment.isHex()),
            match: this,
            effect: [
                ability.effects.modifyBullets(1),
                ability.effects.modifyInfluence(1),
                ability.effects.modifySkillRating('huckster', 1)
            ]
        });
    }
}
export = IvorHawley;
