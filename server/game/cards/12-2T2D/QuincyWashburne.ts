import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class QuincyWashburne extends DudeCard {
    static code = '20020';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Quincy Washburne',
            when: {
                onGadgetInvented: event => event.scientist === this && this.booted &&
                    event.gadget.hasKeyword('weapon')
            },
            message: context => this.game.addMessage('{0} uses {1} to unboot him', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context);
            }
        });
    }
}
export = QuincyWashburne;
