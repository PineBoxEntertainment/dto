import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class JackieSanjuro extends DudeCard {
    static code = '22018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.isParticipating() &&
                this.game.shootout.getPosseByPlayer(this.controller)?.getDudes().length === 1,
            match: this,
            effect: [
                ability.effects.modifyValue(4),
                ability.effects.setAsStud()
            ]
        });
        this.persistentEffect({
            match: this,
            effect: ability.effects.cannotAttachCards(this, attachment => attachment instanceof DrawCard && attachment.hasKeyword('weapon') && !attachment.hasKeyword('melee'))
        });
    }
}
export = JackieSanjuro;
