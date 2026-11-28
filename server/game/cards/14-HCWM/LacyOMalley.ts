import type AbilityDsl = require('../../abilitydsl.js');
import LegendCard = require('../../legendcard.js');

class LacyOMalley extends LegendCard {
    static code = '22003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this.owner,
            effect: [
                ability.effects.cardsCannotLeaveDiscard(this, context => {
                    if(typeof context !== 'object' || context === null || !('ability' in context)) {
                        return false;
                    }
                    const currentAbility = context.ability;
                    return typeof currentAbility === 'object' && currentAbility !== null &&
                        'isCardAbility' in currentAbility && typeof currentAbility.isCardAbility === 'function' &&
                        !!currentAbility.isCardAbility();
                }),
                ability.effects.discardAllDuringNightfall()
            ]
        });
    }
}

export = LacyOMalley;
