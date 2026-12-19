import { requireCard, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class LarrySevensSwift extends DudeCard {
    static code = '20029';
    setupCardAbilities() {
        this.reaction({
            when: {
                onPossesFormed: event => event.shootout.getPosseByPlayer(this.controller)?.isInPosse(this) &&
                    (!this.booted || this.controller.firstPlayer)
            },
            target: {
                activePromptTitle: 'Larry "Sevens" Swift',
                cardCondition: { location: 'play area', controller: 'current', condition: card => card instanceof DrawCard && card.parent === this },
                cardType: ['spell'],
                gameAction: 'boot',
                autoSelect: true
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select an attachment',
                        waitingPromptTitle: 'Waiting for opponent to select an attachment',
                        cardCondition: card => card.location === 'play area' &&
                            card.controller !== this.controller &&
                            card.isParticipating(),
                        cardType: ['spell', 'goods', 'action'],
                        gameAction: 'boot',
                        onSelect: (player, card) => {
                            const selectedCard = requireCard(card);
                            this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} and boots {2} to boot {3}', player, this, chosenTarget, selectedCard);
                            });
                            return true;
                        }
                    });
                });
            }
        });
    }
}
export = LarrySevensSwift;
