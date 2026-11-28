import { requireCard } from '../../types/cardScripts.js';
import { GameLocation } from '../../gamelocation.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class RabidRanceHitchcock extends DudeCard {
    static code = '19015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            condition: () => !this.locationCard.owner.equals(this.controller),
            match: card => card.uuid === this.gamelocation,
            effect: ability.effects.modifyControl(1)
        });
        this.persistentEffect({
            condition: () => this.isWanted(),
            match: this,
            effect: [
                ability.effects.dynamicBullets(() => this.determineProductionBonus()),
                ability.effects.canMoveWithoutBooting(this, moveOptions => typeof moveOptions === 'object' && moveOptions !== null && 'origin' in moveOptions && 'destination' in moveOptions &&
                    moveOptions.origin instanceof GameLocation && moveOptions.destination instanceof GameLocation &&
                    moveOptions.origin.isHome(this.controller) &&
                    moveOptions.destination.locationCard.isOutOfTown())
            ]
        });
    }
    determineProductionBonus() {
        if (this.locationCard.getType() !== 'deed') {
            return 0;
        }
        return Number(requireCard(this.locationCard).production) < 3 ? Number(requireCard(this.locationCard).production) : 3;
    }
}
export = RabidRanceHitchcock;
