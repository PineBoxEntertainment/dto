import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class AmityHopkins extends DudeCard {
    static code = '25017';
    setupCardAbilities() {
        this.action({
            title: 'Boot a Dude',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select a dude to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    wanted: true,
                    condition: card => isDudeCard(card) && (card.isInSameLocation(this))
                },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = AmityHopkins;
