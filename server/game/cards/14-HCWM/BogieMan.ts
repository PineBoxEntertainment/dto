import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class BogieMan extends DudeCard {
    static code = '22014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => !this.controller.deadPile.some(card => isDudeCard(card)),
            match: this,
            effect: ability.effects.modifyInfluence(1)
        });
        this.persistentEffect({
            condition: () => this.controller.deadPile.length > 0 || this.controller.getOpponent().deadPile.length > 0,
            match: this,
            effect: ability.effects.dynamicBullets(() => this.findHighestInfInBootHill())
        });
    }
    findHighestInfInBootHill() {
        const oppDeadPile = this.controller.getOpponent().deadPile;
        return this.controller.deadPile.concat(oppDeadPile).reduce<number>((max, card) => {
            if (Number(card.getPrintedStat('influence')) > max) {
                return Number(card.getPrintedStat('influence'));
            }
            return max;
        }, 0);
    }
}
export = BogieMan;
