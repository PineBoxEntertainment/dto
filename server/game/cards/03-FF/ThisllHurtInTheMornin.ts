import { requireOpponent } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class ThisllHurtInTheMornin extends ActionCard {
    static code = '05038';
    setupCardAbilities() {
        this.action({
            title: 'This\'ll Hurt in the Morning',
            playType: ['cheatin resolution'],
            target: {
                activePromptTitle: 'Choose up to 2 cards',
                cardCondition: { location: 'draw hand', controller: 'opponent' },
                numCards: 2
            },
            message: context => this.game.addMessage('{0} uses {1} to discard {2} from {3}\'s draw hand and replaces it/them from {3}\'s draw deck', context.player, this, context.target, requireOpponent(context.player)),
            handler: context => {
                if (!Array.isArray(context.target)) {
                    throw new TypeError('Expected draw-hand selections');
                }
                const chosenTarget = context.target.map(requireCard);
                context.player.discardCards(chosenTarget, (discardedCards) => {
                    const opponent = requireOpponent(context.player);
                    opponent.drawDeckAction(discardedCards.length, card => opponent.moveCardWithContext(card, 'draw hand', context));
                    if (!context.player.isCheatin()) {
                        discardedCards.forEach(card => {
                            this.game.queueSimpleStep(() => {
                                if (opponent.getSpendableGhostRock() > 0) {
                                    context.game.promptForYesNo(opponent, {
                                        title: `Do you want to pay 1 GR for ${card.title} ?`,
                                        onYes: () => {
                                            this.game.transferGhostRock({
                                                from: opponent,
                                                to: context.player,
                                                amount: 1
                                            });
                                            this.game.addMessage('{0} pays 1 GR to {1} so the {2} is not aced as result of {3}', opponent, context.player, card, this);
                                        },
                                        onNo: () => {
                                            this.game.resolveGameAction(GameActions.aceCard({ card }), context);
                                            this.game.addMessage('{0} does not pay 1 GR for the {1} which is aced as result of {2}', opponent, card, this);
                                        }
                                    });
                                }
                                else {
                                    this.game.resolveGameAction(GameActions.aceCard({ card }), context);
                                    this.game.addMessage('{0} does not have 1 GR to pay for the {1} which is aced as result of {2}', opponent, card, this);
                                }
                            });
                        });
                    }
                    opponent.determineHandResult('\'s hand has been changed to');
                }, {}, context);
            }
        });
    }
}
export = ThisllHurtInTheMornin;
