import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class RogerWilcox extends DudeCard {
    static code = '25008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.cannotAttachCards(this, attachment => attachment instanceof DrawCard && attachment.hasKeyword('gadget'))
        });
        this.persistentEffect({
            condition: () => this.isGadgetInThisLocation(),
            match: this,
            effect: [
                ability.effects.modifyBullets(2)
            ]
        });
    }
    isGadgetInThisLocation() {
        return this.game.getNumberOfCardsInPlay(card => card.hasKeyword('gadget') && card.gamelocation === this.gamelocation) > 0;
    }
}
export = RogerWilcox;
