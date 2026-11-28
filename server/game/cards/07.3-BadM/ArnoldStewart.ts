import DrawCard = require('../../drawcard.js');
import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ArnoldStewart extends DudeCard {
    static code = '13008';
    setupCardAbilities() {
        this.action({
            title: 'Arnold Stewart',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a gadget to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && card.parent === this && card.hasKeyword('gadget')
                },
                cardType: ['goods'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                const cards = context.player.drawDeckAction(5, card => {
                    context.player.removeCardFromPile(card);
                });
                context.player.discardCards(cards, discardedCards => {
                    if (!this.booted && discardedCards.find(card => card.hasKeyword('out of town'))) {
                        context.game.promptForYesNo(context.player, {
                            title: 'Do you want to boot ' + this.title + ' to put one Out of Town deed to your hand?',
                            onYes: () => {
                                this.game.resolveGameAction(GameActions.bootCard({ card: this }), context).thenExecute(() => {
                                    this.game.promptForSelect(context.player, {
                                        activePromptTitle: 'Select a card',
                                        waitingPromptTitle: 'Waiting for opponent to select card',
                                        cardCondition: card => discardedCards.some(discarded => discarded === card) && card.hasKeyword('out of town'),
                                        cardType: 'deed',
                                        onSelect: (player, card) => {
                                            const selectedCard = requireCard(card);
                                            if (player.moveCardWithContext(selectedCard, 'hand', context)) {
                                                this.game.addMessage('{0} uses {1} to boot him and {2}, to discard 5 cards from deck and puts {3} in their hand', player, this, chosenTarget, selectedCard);
                                            }
                                            else {
                                                this.game.addMessage('{0} uses {1}, but some effect prevents them from moving {2} to their hand', player, this, selectedCard);
                                            }
                                            return true;
                                        },
                                        source: this
                                    });
                                });
                            },
                            onNo: player => {
                                this.game.addMessage('{0} uses {1} and boots {2} to discard 5 cards from deck, but does not put any Out of Town deed into their hand', player, this, chosenTarget);
                            },
                            source: this
                        });
                    }
                    else {
                        this.game.addMessage('{0} uses {1} and boots {2} to discard 5 cards from deck, but does not put any Out of Town deed into their hand', context.player, this, chosenTarget);
                    }
                }, {}, context);
            }
        });
    }
}
export = ArnoldStewart;
