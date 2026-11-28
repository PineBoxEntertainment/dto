import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class MazaGangHideout extends DeedCard {
    static code = '11014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.preventAdjacency(this.game.townsquare, this.uuid)
            ]
        });
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.dynamicProduction(() => this.adjacentLocations().length)
            ]
        });
    }
}
export = MazaGangHideout;
