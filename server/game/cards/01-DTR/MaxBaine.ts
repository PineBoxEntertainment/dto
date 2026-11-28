import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MaxBaine extends DudeCard {
    static code = '01034';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.controller.cardsInPlay.reduce((count, card) => {
                if (card.hasKeyword('ranch')) {
                    return count + 1;
                }
                return count;
            }, 0) >= 2,
            match: this,
            effect: ability.effects.modifyControl(1)
        });
        this.persistentEffect({
            targetController: 'current',
            condition: () => true,
            match: card => isDudeCard(card) && card.locationCard.hasKeyword('ranch') && !this.equals(card),
            effect: [
                ability.effects.modifyInfluence(1),
                ability.effects.modifyValue(3)
            ]
        });
    }
}
export = MaxBaine;
