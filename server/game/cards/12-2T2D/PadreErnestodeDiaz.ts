import { requireCard, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class PadreErnestodeDiaz extends DudeCard {
    static code = '20018';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: () => this.controller.getOpponent().isCheatin() &&
                    this.hasAttachment(att => att.hasKeyword('Miracle') && !att.booted)
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                context.game.promptForYesNo(context.player, {
                    title: 'Do you want to boot a Miracle?',
                    onYes: () => {
                        resolvedAbility.selectAnotherTarget(context.player, context, {
                            promptTitle: this.title,
                            activePromptTitle: 'Select a miracle to boot',
                            waitingPromptTitle: 'Waiting for opponent to select a card',
                            cardCondition: card => card instanceof DrawCard && card.parent === this && card.getType() === 'spell' && card.isMiracle(),
                            gameAction: 'boot',
                            onSelect: (p, card) => {
                                const selectedCard = requireCard(card);
                                this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                                    this.game.resolveGameAction(GameActions.drawCards({ player: p, amount: 1 }), context).thenExecute(() => {
                                        this.game.addMessage('{0} uses {1} to boot {2} and draw a card', p, this, selectedCard);
                                    });
                                });
                                return true;
                            }
                        });
                    },
                    source: this
                });
            }
        });
    }
}
export = PadreErnestodeDiaz;
