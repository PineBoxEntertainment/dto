import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class Hustings extends DeedCard {
    static code = '03011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => isDudeCard(card) &&
                !card.controller.equals(this.controller) &&
                !card.booted &&
                this.game.isHome(card.gamelocation, card.controller),
            effect: [
                ability.effects.modifyInfluence(-1)
            ]
        });
    }
}
export = Hustings;
