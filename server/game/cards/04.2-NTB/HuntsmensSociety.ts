import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class HuntsmensSociety extends DeedCard {
    static code = '07010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            condition: () => true,
            match: card => isDudeCard(card) &&
                (card.gamelocation === this.gamelocation || card.isAdjacent(this.gamelocation)) &&
                Number(card.value) >= 10,
            effect: ability.effects.modifyUpkeep(-1)
        });
    }
}
export = HuntsmensSociety;
