import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class BaijiuSue extends DudeCard {
    static code = '21009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => this.location === 'play area' && this.locationCard.hasKeyword('Saloon') && this.locationCard.getType() === 'deed',
            match: card => card.uuid === this.gamelocation,
            effect: ability.effects.modifyControl(1)
        });
    }
}
export = BaijiuSue;
