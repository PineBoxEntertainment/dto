import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ChristinePerfectExp1 extends DudeCard {
    static code = '25024';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            // Add always-on condition if effect is state dependent so it will be 
            // rechecked after every event
            condition: () => this.game.shootout && this.game.shootout.isJob() &&
                this.isParticipating() &&
                this.game.shootout.belongsToLeaderPlayer(this),
            match: this,
            effect: [
                ability.effects.setAsStud()
            ]
        });
    }
}
export = ChristinePerfectExp1;
