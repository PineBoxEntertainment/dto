import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireCard, requireBoardCard, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class RunEmDown extends ActionCard {
    static code = '01125';
    setupCardAbilities() {
        this.action({
            title: 'Run \'Em Down',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose location with mounted dudes',
                cardCondition: {
                    location: 'play area',
                    condition: card => this.game.getDudesAtLocation(card.gamelocation).some(occupant => occupant && occupant.hasHorse())
                },
                cardType: ['location']
            },
            handler: context => {
                const chosenTarget = requireBoardCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select dudes with horse',
                    waitingPromptTitle: 'Waiting for opponent to select mounted dudes',
                    multiSelect: true,
                    numCards: 0,
                    cardCondition: card => isDudeCard(card) && (card.controller === context.player && card.gamelocation === chosenTarget.uuid && card.hasHorse()),
                    cardType: 'dude',
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireDude);
                        resolvedAbility.selectAnotherTarget(player, context, {
                            activePromptTitle: 'Select a dude to be ran down',
                            waitingPromptTitle: 'Waiting for opponent to select dude',
                            cardCondition: card => card.location === 'play area' && card.isAdjacent(chosenTarget.uuid) && !card.hasHorse(),
                            cardType: 'dude',
                            gameAction: ['moveDude'],
                            onSelect: (player, runnedSelection) => {
                                const runnedDude = requireDude(runnedSelection);
                                let action = GameActions.simultaneously(selectedCards.map(card => GameActions.moveDude({
                                    card: card,
                                    targetUuid: runnedDude.gamelocation
                                })));
                                this.game.resolveGameAction(action).thenExecute(() => {
                                    this.game.resolveGameAction(GameActions.bootCard({ card: runnedDude }), context).thenExecute(() => {
                                        resolvedAbility.selectAnotherTarget(player, context, {
                                            activePromptTitle: 'Select a dude to call out ' + runnedDude.title,
                                            waitingPromptTitle: 'Waiting for opponent to select dude',
                                            cardCondition: card => card.location === 'play area' && card.gamelocation === runnedDude.gamelocation,
                                            cardType: 'dude',
                                            gameAction: ['callout'],
                                            onSelect: (player, callerSelection) => {
                                                const callerDude = requireDude(callerSelection);
                                                this.game.resolveGameAction(GameActions.callOut({ caller: callerDude, callee: runnedDude }), context);
                                                this.game.addMessage('{0} uses {1} to move {2} to {3}, boot {4} and call them out', player, this, selectedCards, runnedDude.locationCard, runnedDude);
                                                return true;
                                            },
                                            onCancel: player => this.game.addMessage('{0} uses {1} to move {2} to {3} and boot {4}', player, this, selectedCards, runnedDude.locationCard, runnedDude)
                                        });
                                    });
                                });
                                return true;
                            }
                        });
                        return true;
                    }
                });
            }
        });
    }
}
export = RunEmDown;
