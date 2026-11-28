import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');

class NoahJonahWhateley extends DudeCard {
    static code = '26009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.isParticipating() && this.isAtHome(),
            match: card => card instanceof DudeCard && card.isParticipating() && card.controller === this.controller && card.hasKeyword('huckster'),
            effect: ability.effects.setAsStud()
        });
    }
}

export = NoahJonahWhateley;
