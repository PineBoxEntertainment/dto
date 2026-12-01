import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class Yiska extends DudeCard {
    static code = '23016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords(['sidekick']),
            match: this,
            effect: ability.effects.modifyBullets(2)
        });
    }
}
export = Yiska;
