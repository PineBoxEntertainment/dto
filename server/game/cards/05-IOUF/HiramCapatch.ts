import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class HiramCapatch extends DudeCard {
    static code = '09011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.currentPhase === PhaseNames.Upkeep,
            match: card => !card.equals(this) &&
                card.location === 'play area' &&
                card.controller.equals(this.controller) &&
                isDudeCard(card) &&
                card.isNearby(this.gamelocation),
            effect: ability.effects.modifyInfluence(1)
        });
    }
}
export = HiramCapatch;
