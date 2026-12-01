import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class BaiYangChen extends DudeCard {
    static code = '09014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isInOpponentsHome(),
            match: this,
            effect: ability.effects.modifyUpkeep(-1)
        });
        this.persistentEffect({
            condition: () => this.isInOpponentsHome(),
            match: player => player === this.controller,
            effect: ability.effects.modifyHandSize(2)
        });
    }
}
export = BaiYangChen;
