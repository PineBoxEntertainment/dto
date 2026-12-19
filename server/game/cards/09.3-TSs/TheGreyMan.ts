import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class TheGreyMan extends DudeCard {
    static code = '17009';
    setupCardAbilities() {
        this.action({
            title: 'The Grey Man',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select a dude to send home booted',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: {
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation && Number(card.value) <= Number(this.bullets))
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
            }
        });
    }
}
export = TheGreyMan;
