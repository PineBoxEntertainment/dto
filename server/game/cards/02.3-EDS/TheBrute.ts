import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class TheBrute extends DudeCard {
    static code = '04001';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onCardAced: event => event.card === this && event.isCasualty
            },
            location: 'dead pile',
            handler: context => {
                this.game.resolveGameAction(GameActions.decreaseCasualties({
                    player: context.player,
                    amount: 2
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} reduces their casualties by 2 thanks to {1}', context.player, this);
                });
            }
        });
    }
}
export = TheBrute;
