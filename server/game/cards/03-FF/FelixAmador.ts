import DrawCard = require('../../drawcard.js');
import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class FelixAmador extends DudeCard {
    static code = '05018';
    setupCardAbilities() {
        this.action({
            title: 'Félix Amador',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select miracle to boot',
                cardCondition: { location: 'play area', condition: card => card instanceof DrawCard && card.parent === this },
                cardType: ['spell'],
                gameAction: 'boot',
                autoSelect: true
            },
            message: context => this.game.addMessage('{0} uses {1} and boots {2} to look at the top card of their deck', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => this.game.resolveGameAction(GameActions.lookAtDeck(context => ({
                    player: context.player,
                    lookingAt: context.player, context
                })), context));
            }
        });
    }
}
export = FelixAmador;
