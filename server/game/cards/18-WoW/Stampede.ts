import { requireContext } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');

class Stampede extends ActionCard {
    static code = '26058';

    setupCardAbilities() {
        this.job({
            title: 'STAMPEDE!',
            playType: 'noon',
            target: 'townsquare',
            onSuccess: (job, context) => {
                const action = GameActions.simultaneously(
                    this.game.townsquare.getDudes().map(card => GameActions.bootCard({ card: card }))
                );
                this.game.resolveGameAction(action, context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot all dudes in Town Square.', requireContext(context).player, this);
                    this.game.addAlert('warning', '{0} Town Square adjacency effect is not implemented.', this);
                });
            }
        });
    }
}

export = Stampede;
