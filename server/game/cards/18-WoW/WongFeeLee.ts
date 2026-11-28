import { requireOpponent, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');

class WongFeeLee extends DudeCard {
    static code = '26002';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout,
            match: this,
            effect: ability.effects.dynamicSkillRating('kung fu', () => this.getDudesInPosse())
        });
    }

    getDudesInPosse() {
        if(!this.game.shootout) {
            return 0;
        }
        const posse = requireShootout(this.game).getPosseByPlayer(requireOpponent(this.controller));

        if(posse) {
            return posse.getDudes().length;
        }
        return 0;
    }
}

export = WongFeeLee;
