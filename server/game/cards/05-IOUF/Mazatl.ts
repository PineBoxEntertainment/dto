import { requireBoardCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class Mazatl extends DudeCard {
    static code = '09017';
    setupCardAbilities() {
        this.action({
            title: 'Mazatl',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose destination',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card.hasAttachment(att => att.hasKeyword('totem'))
                },
                cardType: ['location']
            },
            actionContext: { card: this, gameAction: 'moveDude' },
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                return this.game.addMessage('{0} uses {1} to move himself to {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireBoardCard(context.target);
                this.game.resolveGameAction(GameActions.moveDude({ card: this, targetUuid: chosenTarget.uuid }), context);
            }
        });
    }
}
export = Mazatl;
