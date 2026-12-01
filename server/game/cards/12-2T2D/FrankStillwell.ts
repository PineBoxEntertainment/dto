import { requireShootout } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class FrankStillwell extends DudeCard {
    static code = '20027';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDudeJoinedPosse: event => !event.leaderPosse &&
                    this.equals(event.card) &&
                    event.card.isWanted()
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context).thenExecute(() => {
                    this.game.addMessage('{0} unboots {1} after he joins the posse', context.player, this);
                });
            }
        });
        this.reaction({
            title: 'React: Frank Stillwell',
            when: {
                onPossesFormed: () => this.isParticipating()
            },
            message: context => this.game.addMessage('{0} uses {1} to send him home booted', context.player, this),
            handler: context => {
                requireShootout(this.game).sendHome(this, context);
            }
        });
    }
}
export = FrankStillwell;
