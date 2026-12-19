import { findOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class WongFeeLee extends DudeCard {
    static code = '26002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => (this.game.shootout?.getPosseSize(this.controller) || 0) > 0,
            match: this,
            effect: ability.effects.dynamicSkillRating('kung fu', () => this.game.shootout?.getPosseByPlayer(findOpponent(this.controller))?.getDudes().length || 0)
        });
    }
}
export = WongFeeLee;
