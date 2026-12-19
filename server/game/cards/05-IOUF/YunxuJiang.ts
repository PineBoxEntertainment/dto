import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class YunxuJiang extends DudeCard {
    static code = '09012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isParticipating() &&
                (this.game.getShootoutLocationCard().controller.equals(this.controller) || this.game.isHome(this.gamelocation, this.controller)),
            match: card => isDudeCard(card) && card.isParticipating() && card.controller.equals(this.controller) && !card.equals(this),
            effect: [
                ability.effects.modifyBullets(1),
                ability.effects.modifyValue(1)
            ]
        });
    }
}
export = YunxuJiang;
