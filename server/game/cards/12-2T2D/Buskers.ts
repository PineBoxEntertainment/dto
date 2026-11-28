import type { CardScriptEvent } from '../../types/gameEvents.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class Buskers extends DudeCard {
    static code = '20007';
    setupCardAbilities() {
        this.reaction<CardScriptEvent<'onDudeMoved'>>({
            title: 'React: Buskers',
            when: {
                onDudeMoved: event => event.target === this.gamelocation &&
                    event.card.controller.ghostrock > this.controller.ghostrock
            },
            handler: context => {
                if (context.event.card.controller.getSpendableGhostRock() >= 2) {
                    this.game.transferGhostRock({
                        amount: 2,
                        from: context.event.card.controller,
                        to: context.player
                    });
                    this.game.addMessage('{0} uses {1} and forces {2} to pay them 2 GR', context.player, this, context.event.card.controller);
                }
                else {
                    this.game.resolveGameAction(GameActions.bootCard({ card: context.event.card }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, context.event.card);
                    });
                }
            }
        });
    }
}
export = Buskers;
