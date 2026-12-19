import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Missed extends ActionCard {
    static code = '01139';
    setupCardAbilities() {
        this.action({
            title: 'Missed!',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Select your dude to unboot',
                cardCondition: { location: 'play area', controller: 'current', participating: true },
                cardType: ['dude'],
                gameAction: 'unboot'
            },
            message: context => this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }));
            }
        });
    }
}
export = Missed;
