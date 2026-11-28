import { requireDude } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ClydeOwens extends DudeCard {
    static code = '01022';
    setupCardAbilities() {
        this.action({
            title: 'Clyde Owens',
            playType: 'noon',
            target: {
                activePromptTitle: 'Select a dude to call out',
                cardCondition: { controller: 'opponent', condition: card => card.canBeCalledOut() && card.gamelocation === this.gamelocation },
                cardType: ['dude'],
                gameAction: 'callout'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.callOut({
                    caller: this,
                    callee: chosenTarget,
                    isCardEffect: true,
                    canReject: !chosenTarget.isWanted()
                }), context);
            }
        });
    }
}
export = ClydeOwens;
