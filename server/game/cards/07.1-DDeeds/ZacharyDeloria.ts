import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
class ZacharyDeloria extends DudeCard {
    static code = '11007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.controller.getFaction() === Factions.FirstPeoples,
            match: this,
            effect: ability.effects.dynamicBullets(() => this.getHighestInfluenceHere())
        });
    }
    getHighestInfluenceHere() {
        const gameLocation = this.getGameLocation();
        const dudesHere = gameLocation ? gameLocation.getDudes(dude => !!dude.controller.equals(this.controller)) : [];
        return dudesHere.reduce((memo: number, dude) => Number(dude.influence) > memo ? Number(dude.influence) : memo, 0);
    }
}
export = ZacharyDeloria;
