import { requireBoardCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class UncleHowardBearclaw extends DudeCard {
    static code = '26016';
    setupCardAbilities() {
        this.action({
            title: '"Uncle" Howard Bearclaw',
            playType: 'noon',
            target: {
                activePromptTitle: 'Select an Out of Town deed to move to.',
                cardCondition: {
                    location: 'play area',
                    condition: card => card.hasKeyword('out of town') },
                cardType: 'deed'
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.moveDude({
                    card: this,
                    targetUuid: requireBoardCard(context.target).uuid
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to move to {2}.', context.player, this, context.target);
                });
            }
        });
    }
}

export = UncleHowardBearclaw;
