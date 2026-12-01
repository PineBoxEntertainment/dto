import DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class ArielleMoriah extends DudeCard {
    static code = '22006';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Arielle Moriah',
            when: {
                onCardBooted: event => event.card === this && event.context &&
                    event.context.source && event.context.source instanceof DrawCard && event.context.source.hasKeyword('miracle')
            },
            message: context => this.game.addMessage('{0} uses {1} to unboot her', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context);
            }
        });
    }
}
export = ArielleMoriah;
