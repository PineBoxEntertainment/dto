import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class JakeSmiley extends DudeCard {
    static code = '04009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.currentPhase === PhaseNames.Sundown,
            match: this,
            effect: ability.effects.modifyInfluence(2)
        });
    }
}
export = JakeSmiley;
