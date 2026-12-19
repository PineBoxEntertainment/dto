import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class HiredGuns extends ActionCard {
    static code = '01106';
    setupCardAbilities() {
        this.action({
            title: 'Place a dude from your discard pile into your hand',
            playType: 'noon',
            target: {
                activePromptTitle: 'Select a dude',
                cardCondition: { location: 'discard pile', controller: 'current' },
                cardType: 'dude'
            },
            message: context => this.game.addMessage('{0} uses {1} to place {2} into their hand', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.resolveGameAction(GameActions.addToHand({ card: chosenTarget }), context);
            }
        });
    }
}
export = HiredGuns;
