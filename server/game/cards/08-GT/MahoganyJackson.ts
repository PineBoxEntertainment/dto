import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class MahoganyJackson extends DudeCard {
    static code = '14011';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDudeJoinedPosse: event => this.equals(event.card)
            },
            message: context => this.game.addMessage('{0} discards 2 cards from top of their deck thanks to {1}', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.discardTopCards({ player: context.player, amount: 2 }), context);
            }
        });
    }
}
export = MahoganyJackson;
