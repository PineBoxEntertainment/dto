import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class TheVeiledCrossing extends DeedCard {
    static code = '25035';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: this,
            effect: [
                ability.effects.additionalDynamicAdjacency(card => !card.equals(this) &&
                    card.location === 'play area' &&
                    card.isLocationCard() &&
                    card.hasKeyword('holy ground'), this.uuid)
            ]
        });
    }
}
export = TheVeiledCrossing;
