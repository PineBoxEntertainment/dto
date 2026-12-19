import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class QUATERMAN extends DudeCard {
    static code = '04010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.cannotIncreaseBullets('any', context => !this.isValidSource(context.source)),
                ability.effects.cannotDecreaseBullets('any', context => !this.isValidSource(context.source)),
                ability.effects.cannotBeSetToDraw('any', context => !this.isValidSource(context.source)),
                ability.effects.cannotBeBooted('any', context => context.ability && context.ability.isCardAbility()),
                ability.effects.cannotBeMoved('any', context => context.ability && context.ability.isCardAbility())
            ]
        });
    }
    isValidSource(source: unknown) {
        return source instanceof DrawCard && source.getType() === 'goods' &&
            source.parent === this;
    }
}
export = QUATERMAN;
