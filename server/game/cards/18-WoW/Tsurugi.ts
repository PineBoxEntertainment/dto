import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');

class Tsurugi extends DudeCard {
    static code = '26025';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords(['melee']),
            match: this,
            effect: ability.effects.modifyBullets(2)
        });
    }
}

export = Tsurugi;
