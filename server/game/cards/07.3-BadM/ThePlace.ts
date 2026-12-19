import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class ThePlace extends DeedCard {
    static code = '13012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => card instanceof DeedCard && !card.isSameStreet(this) && card.owner.leftmostLocation() === card.getGameLocation(),
            effect: ability.effects.modifyProduction(2)
        });
    }
}
export = ThePlace;
