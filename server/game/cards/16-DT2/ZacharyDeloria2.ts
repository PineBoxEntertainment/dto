import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
class ZacharyDeloria2 extends DudeCard {
    static code = '24060';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isInTownSquare(),
            match: this,
            effect: ability.effects.modifyInfluence(1)
        });
        this.persistentEffect({
            condition: () => this.controller.getFaction() === Factions.FirstPeoples,
            match: this,
            effect: ability.effects.dynamicBullets(() => this.getHighestInfluenceHere())
        });
    }
    getHighestInfluenceHere() {
        const gameLocation = this.getGameLocation();
        const dudesHere = gameLocation ? gameLocation.getDudes(dude => Boolean(dude.controller.equals(this.controller))) : [];
        const highestInfHere = dudesHere.reduce((memo, dude) => Number(dude.influence) > memo ? Number(dude.influence) : memo, 0);
        return Math.min(highestInfHere, 4);
    }
}
export = ZacharyDeloria2;
