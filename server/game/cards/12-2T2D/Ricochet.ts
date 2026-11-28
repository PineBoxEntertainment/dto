import { findOpponent, requireDude, requireShootout } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Ricochet extends ActionCard {
    static code = '20056';
    setupCardAbilities() {
        this.action({
            title: 'Ricochet',
            playType: ['cheatin resolution'],
            handler: context => {
                if (this.game.shootout) {
                    const opponent = findOpponent(context.player);
                    const shooter = requireShootout(this.game).getPosseByPlayer(opponent)?.shooter;
                    this.game.resolveGameAction(GameActions.discardCard({ card: requireDude(shooter) }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, shooter);
                    });
                    if (!context.player.isCheatin()) {
                        this.game.resolveGameAction(GameActions.decreaseCasualties({ player: context.player }), context);
                        context.player.drawCardsToHand(1, context);
                        this.game.addMessage('{0} does not take any casualties this round and draws a card thanks to {1}', context.player, this);
                    }
                }
            }
        });
    }
}
export = Ricochet;
