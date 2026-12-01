import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class RedTears extends DudeCard {
    static code = '26029';
    setupCardAbilities() {
        this.reaction({ title: 'React: Gain ghost rock for a planted Totem',
            when: { onCardAttached: event => event.attachment.isTotem() && event.target.uuid === this.gamelocation },
            handler: context => this.game.resolveGameAction(GameActions.gainGhostRock({ player: context.player, amount: 1 }), context)
        });
    }
}
export = RedTears;
