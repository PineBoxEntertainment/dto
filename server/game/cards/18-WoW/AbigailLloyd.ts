import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class AbigailLloyd extends DudeCard {
    static code = '26022';
    setupCardAbilities() {
        this.action({
            title: 'Abigail Lloyd',
            playType: 'resolution',
            target: {
                activePromptTitle: 'Select an opposing goods or spell to discard.',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',

                    condition: card => this.controller.isCheatin() && card.isOpposing(this.controller)
                },
                cardType: ['goods', 'spell']
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.discardCard({ card: requireCard(context.target) }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to discard {2} from play.', context.player, this, context.target);
                });
            }
        });
    }
}

export = AbigailLloyd;
