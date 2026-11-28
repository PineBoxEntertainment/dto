import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class JWByrne extends DudeCard {
    static code = '06009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords('weapon'),
            match: this,
            effect: ability.effects.modifyBullets(1)
        });
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords('attire'),
            match: this,
            effect: ability.effects.modifyInfluence(1)
        });
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords('horse'),
            match: this,
            effect: ability.effects.modifyUpkeep(-1)
        });
    }
}
export = JWByrne;
