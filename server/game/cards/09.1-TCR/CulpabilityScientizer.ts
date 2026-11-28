import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class CulpabilityScientizer extends GoodsCard {
    static code = '15011';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onGadgetInvented: event => event.gadget === this
            },
            handler: context => {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area'),
                    cardType: 'dude',
                    gameAction: 'addBounty',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.addBounty({ card: selectedCard, amount: 2 }), context);
                        this.game.addMessage('{0} gives {1} 2 bounty thanks to {2}', player, selectedCard, this);
                        return true;
                    }
                });
            }
        });
        this.action({
            title: 'Culpability Scientizer',
            playType: ['noon'],
            // cannot use discard cost without additional code because then we lose information
            // about the location
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.discardCard({ card: this }), context).thenExecute(() => {
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Select dude to call out',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && card.location === 'play area' &&
                            card.gamelocation === chosenTarget.gamelocation &&
                            card.controller !== this.controller &&
                            card.isWanted(),
                        cardType: 'dude',
                        gameAction: 'callout',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            const eventHandler = () => {
                                this.game.once('onPlayWindowOpened', () => {
                                    this.game.makePlayOutOfOrder(player, this, { title: 'Make shootout play' });
                                });
                            };
                            this.game.once('onDudeAcceptedCallOut', eventHandler);
                            this.game.once('onCardCallOutFinished', () => {
                                this.game.removeListener('onDudeAcceptedCallOut', eventHandler);
                            });
                            this.game.addMessage('{0} uses {1} and chooses {2} to call out {3}', context.player, this, chosenTarget, selectedCard);
                            this.game.resolveGameAction(GameActions.callOut({ caller: chosenTarget, callee: selectedCard }), context);
                            return true;
                        }
                    });
                });
            }
        });
    }
}
export = CulpabilityScientizer;
