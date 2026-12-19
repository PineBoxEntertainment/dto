import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ErikSamson extends DudeCard {
    static code = '11009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachment(attachment => attachment.hasKeyword('Mystical')),
            match: this,
            effect: [
                ability.effects.modifyInfluence(1)
            ]
        });
        this.persistentEffect({
            condition: () => this.hasAttachment(attachment => attachment.hasAllOfKeywords(['Melee', 'Weapon'])),
            match: this,
            effect: [
                ability.effects.setAsStud()
            ]
        });
    }
}
export = ErikSamson;
