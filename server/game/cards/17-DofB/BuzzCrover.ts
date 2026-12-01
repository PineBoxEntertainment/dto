import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class BuzzCrover extends DudeCard {
    static code = '25001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: this,
            effect: [
                ability.effects.dynamicBullets(() => this.getBuzzBonus())
            ]
        });
    }
    getBuzzBonus() {
        const locations: string[] = [];
        const numOfLocations = this.controller.cardsInPlay.reduce((memo, card) => {
            if(isDudeCard(card) && !card.equals(this) && card.isNearby(this.gamelocation) && !locations.includes(card.gamelocation)) {
                locations.push(card.gamelocation);
                return memo + 1;
            }
            return memo;
        }, 0);
        return numOfLocations > 4 ? 4 : numOfLocations;
    }
}
export = BuzzCrover;
