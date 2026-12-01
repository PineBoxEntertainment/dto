import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class Randall2 extends DudeCard {
    static code = '24014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.numberOfLocations() >= 3,
            match: player => player.equals(this.controller),
            effect: ability.effects.modifyHandSize(1)
        });
    }
    numberOfLocations() {
        const locations: string[] = [];
        return this.controller.cardsInPlay.reduce((memo, card) => {
            if(isDudeCard(card) && !card.locationCard.isOutOfTown() && !locations.includes(card.gamelocation)) {
                locations.push(card.gamelocation);
                return memo + 1;
            }
            return memo;
        }, 0);
    }
}
export = Randall2;
