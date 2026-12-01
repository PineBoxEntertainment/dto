import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class Randall extends DudeCard {
    static code = '09005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.location === 'play area' &&
                this.game.currentPhase !== 'setup' &&
                this.game.getDudesAtLocation(this.gamelocation).length > 2,
            match: player => player === this.controller,
            effect: ability.effects.modifyHandSize(1)
        });
    }
}
export = Randall;
