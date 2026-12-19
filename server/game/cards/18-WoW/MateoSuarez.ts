import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class MateoSuarez extends DudeCard {
    static code = '26021';
    setupCardAbilities() {
        this.reaction({ title: 'React: Draw a card', when: { onCardBountyAdded: event => event.card === this && event.bounty > 0 },
            handler: context => this.game.resolveGameAction(GameActions.drawCards({ player: context.player, amount: 1 }), context)
        });
    }
}
export = MateoSuarez;
