import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class NoahJonahWhateley extends DudeCard {
    static code = '26009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isParticipating() && this.game.shootout?.gamelocation === this.controller.requireOutfit().uuid,
            match: card => isDudeCard(card) && card.hasKeyword('Huckster') && card.isParticipating() && card.controller === this.controller,
            effect: ability.effects.setAsStud()
        });
    }
}
export = NoahJonahWhateley;
