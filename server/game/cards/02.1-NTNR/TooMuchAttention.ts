import DrawCard = require('../../drawcard.js');
import { requireDude, requireCard } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions');
class TooMuchAttention extends ActionCard {
    static code = '02021';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Boot a wanted Dude',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'any', wanted: true },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            message: context => this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
            }
        });
        this.action({
            title: 'Noon: Boot a card with 1 or more CP',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a card',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card instanceof DrawCard && !!card.control
                },
                gameAction: 'boot'
            },
            message: context => this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = TooMuchAttention;
