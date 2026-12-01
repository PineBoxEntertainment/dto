import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class TheTombstoneHaint extends DudeCard {
    static code = '22004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.currentPhase === PhaseNames.Upkeep || this.game.currentPhase === PhaseNames.Production,
            match: this,
            effect: ability.effects.modifyInfluence(2)
        });
    }
}
export = TheTombstoneHaint;
