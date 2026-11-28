import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class NewVarneyNosferatu extends DudeCard {
    static code = '23028';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onPhaseStarted: event => event.phase === PhaseNames.HighNoon &&
                    (this.gamelocation === this.game.townsquare.uuid ||
                        this.locationCard && this.locationCard.hasKeyword('public'))
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.sendHome({ card: this }), context).thenExecute(() => {
                    this.game.addMessage('{0} is forced to send {1} home booted because he is in a Public location', context.player, this);
                });
            }
        });
    }
}
export = NewVarneyNosferatu;
