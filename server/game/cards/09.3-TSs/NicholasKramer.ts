import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class NicholasKramer extends DudeCard {
    static code = '17007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: this,
            effect: ability.effects.dynamicBullets(() => this.getKramerBulletBonus())
        });
    }
    getKramerBulletBonus() {
        const numOfGadgets = this.controller.cardsInPlay.filter(card => card.isGadget()).length;
        return numOfGadgets > 4 ? 4 : numOfGadgets;
    }
}
export = NicholasKramer;
