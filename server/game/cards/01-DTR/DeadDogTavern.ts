import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class DeadDogTavern extends DeedCard {
    static code = '01062';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.determineControlByBullets()
        });
    }
}
export = DeadDogTavern;
