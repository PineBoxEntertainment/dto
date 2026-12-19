import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class AlanCampbell extends DudeCard {
    static code = '24046';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Alan Campbell',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select a dude to callout',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.influence === 0 &&
                        card.gamelocation === this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: 'callout'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to call out {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.callOut({ caller: this, callee: chosenTarget }), context);
            }
        });
    }
}
export = AlanCampbell;
