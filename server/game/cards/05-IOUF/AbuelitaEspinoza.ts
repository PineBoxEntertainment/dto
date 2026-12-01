import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AbuelitaEspinoza extends DudeCard {
    static code = '09013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isAtDeed() &&
                this.locationCard.owner !== this.controller,
            match: card => !card.equals(this) &&
                card.location === 'play area' &&
                card.controller.equals(this.controller) &&
                isDudeCard(card),
            effect: ability.effects.modifyUpkeep(-1)
        });
    }
}
export = AbuelitaEspinoza;
