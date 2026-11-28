import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class JokersSmile extends DeedCard {
    static code = '12011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onCardAced: event => event.card.getType() === 'joker' &&
                    this.game.currentPhase === PhaseNames.Gambling &&
                    event.originalLocation === 'draw hand'
            },
            message: context => this.game.addMessage('{0} gains 1 GR thanks to the {1}', context.player, this),
            handler: () => {
                this.controller.modifyGhostRock(1);
            }
        });
        this.action({
            title: 'Discard a Joker from hand',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a joker to discard',
                cardCondition: { location: 'hand', controller: 'current' },
                cardType: ['joker'],
                gameAction: 'discard'
            },
            // The legacy action-level autoSelect property was ignored.
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} and discards {2} to gain 1 GR and draw a card', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                    context.player.modifyGhostRock(1);
                    context.player.drawCardsToHand(1, context);
                });
            }
        });
        this.action({
            title: 'Move a Joker from Boot Hill',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1)
            ],
            handler: context => {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select a joker to move to discard',
                    waitingPromptTitle: 'Waiting for opponent to select joker',
                    cardCondition: card => card.location === 'dead pile' && card.controller === context.player,
                    cardType: 'joker',
                    autoSelect: true,
                    onSelect: (player, card) => {
                        const selectedCard = requireCard(card);
                        if (player.moveCardWithContext(selectedCard, 'discard pile', context)) {
                            this.game.addMessage('{0} uses {1} and pays 1 GR to move {2} from Boot Hill to discard pile', player, this, selectedCard);
                        }
                        else {
                            this.game.addMessage('{0} uses {1}, but some effect prevents them from moving {2}', player, this, selectedCard);
                        }
                        return true;
                    }
                });
            }
        });
    }
}
export = JokersSmile;
