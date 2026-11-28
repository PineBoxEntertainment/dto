import { requireDudes } from '../../types/cardScripts.js';
import { requireOpponent } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import GameActions = require('../../GameActions/index.js');
class LightingTheFuse extends ActionCard {
    static code = '16020';
    setupCardAbilities() {
        this.action({
            title: 'Lighting the Fuse',
            playType: 'cheatin resolution',
            target: {
                activePromptTitle: 'Select deed to blow up',
                cardCondition: {
                    location: 'play area',
                    condition: card => this.controller.getOpponent().equals(card.owner)
                },
                cardType: 'deed'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const thecheater = requireOpponent(context.player);
                const kaboomification = () => this.game.resolveGameAction(GameActions.returnCardToHand({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to detonate {2}', context.player, this, chosenTarget);
                });
                if (this.game.currentPhase === PhaseNames.Gambling) {
                    context.game.promptForYesNo(thecheater, {
                        title: `Do you want to send two dudes to disarm the bomb at ${chosenTarget.title}?`,
                        onYes: () => {
                            this.game.promptForSelect(thecheater, {
                                activePromptTitle: 'Select two dudes',
                                waitingPromptTitle: 'Waiting for opponent to select dudes',
                                cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                                    card.controller.equals(thecheater) && !card.booted),
                                cardType: 'dude',
                                gameAction: ['moveDude', 'boot'],
                                multiSelect: true,
                                numCards: 2,
                                mode: 'exactly',
                                onSelect: (p, bombsquad) => {
                                    const selectedBombsquad = requireDudes(bombsquad);
                                    selectedBombsquad.forEach(body => {
                                        this.game.resolveGameAction(GameActions.moveDude({
                                            card: body,
                                            targetUuid: chosenTarget.uuid,
                                            options: { needToBoot: true, allowBooted: true }
                                        }), context);
                                    });
                                    this.game.addMessage('{0} uses {1} on {2}; {3} rush to stop it', context.player, this, chosenTarget, selectedBombsquad);
                                    return true;
                                },
                                onCancel: () => kaboomification(),
                                source: this
                            });
                        },
                        onNo: () => kaboomification(),
                        source: this
                    });
                }
                else { //not gambling, must be a shootout
                    kaboomification();
                }
            },
        });
    }
}
export = LightingTheFuse;
