import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class StAnthonysChapel extends DeedCard {
    static code = '05022';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => card.location === 'play area' &&
                card.gamelocation === this.uuid &&
                card.hasKeyword('abomination'),
            effect: ability.effects.modifyBullets(-1)
        });
        this.persistentEffect({
            condition: () => true,
            match: card => card.location === 'play area' &&
                card.gamelocation === this.uuid &&
                isDudeCard(card),
            effect: ability.effects.modifySkillRating('anySkill', 1)
        });
    }
}
export = StAnthonysChapel;
