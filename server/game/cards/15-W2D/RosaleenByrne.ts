import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class RosaleenByrne extends DudeCard {
    static code = '23022';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Rosaleen Byrne',
            grifter: true,
            cost: ability.costs.bootSelf(),
            handler: context => {
                context.player.redrawFromHand(2, discarded => {
                    this.game.addMessage('{0} uses {1} to discard {2} and draw 2 cards', context.player, this, discarded);
                }, {
                    activePromptTitle: 'Select 2 cards to discard',
                    discardExactly: true,
                    source: this
                }, context);
            }
        });
    }
}
export = RosaleenByrne;
