import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class PrescottUtter extends DudeCard {
    static code = '01019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.dynamicBullets(() => this.getNumberOfLawDogsAtCurrentLocation()),
                ability.effects.dynamicInfluence(() => this.getNumberOfLawDogsAtCurrentLocation())
            ]
        });
    }
    getNumberOfLawDogsAtCurrentLocation() {
        return this.game.getDudesAtLocation(this.gamelocation).filter(dude => dude.belongsToGang('lawdogs')).length;
    }
}
export = PrescottUtter;
