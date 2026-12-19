import type AbilityDsl = require('../../abilitydsl.js');
import DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');

class HarryHighbinder2 extends DudeCard {
    static code = '26023';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.cannotAttachCards(this, card => card instanceof DrawCard && card.getType() === 'goods')
        });
        this.persistentEffect({
            condition: context => !context.source.facedown && context.source.isInTownSquare(),
            effect: ability.effects.enableTownSquareControl()
        });
    }
}

export = HarryHighbinder2;
