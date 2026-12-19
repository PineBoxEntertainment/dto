import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');

class LangrisheTheater extends DeedCard {
    static code = '26034';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => card.getType() === 'dude' && card.hasKeyword('abomination') && card.gamelocation === this.uuid,
            effect: ability.effects.modifyBullets(-1)
        });
    }
}

export = LangrisheTheater;
