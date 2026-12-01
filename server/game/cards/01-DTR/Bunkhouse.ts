import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import type DudeCard = require('../../dudecard.js');
class Bunkhouse extends DeedCard {
    static code = '01071';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => isDudeCard(card) &&
                card.locationCard === this &&
                !this.isAffectedByBunkhouse(card) &&
                (card.influence === 0 || card.influence === 1),
            effect: [
                ability.effects.modifyInfluence(1)
            ]
        });
    }
    isAffectedByBunkhouse(card: DudeCard) {
        // Preserve the legacy metadata lookup; these definitions normally have no source field.
        return card.abilities.persistentEffects.find(effect => Reflect.get(effect, 'source') === this);
    }
}
export = Bunkhouse;
