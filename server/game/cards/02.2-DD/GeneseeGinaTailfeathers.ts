import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class GeneseeGinaTailfeathers extends DudeCard {
    static code = '03009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Genesee "Gina" Tailfeathers',
            grifter: true,
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand()
            ],
            message: context => this.game.addMessage('{0} boots {1} to discard {2} from hand and draw two cards', context.player, this, context.costs.discardFromHand),
            handler: context => context.player.drawCardsToHand(2, context)
        });
    }
}
export = GeneseeGinaTailfeathers;
