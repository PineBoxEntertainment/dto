import type Player = require('../../player.js');
import type DudeCard = require('../../dudecard.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class FlightOfTheLepus extends ActionCard {
    static code = '06021';
    setupCardAbilities() {
        this.action({
            title: 'Flight of the Lepus',
            playType: ['cheatin resolution'],
            handler: context => {
                const numToSelect = context.player.isCheatin() ? 2 : 3;
                this.game.promptForSelect(context.player, {
                    activePromptTitle: `Select up to ${numToSelect} dudes`,
                    waitingPromptTitle: 'Waiting for opponent to select dudes',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        (!this.game.shootout || card.isParticipating())),
                    cardType: 'dude',
                    numCards: numToSelect,
                    multiSelect: true,
                    gameAction: card => {
                        const actions = ['removeFromPosse'];
                        if (!card.isAtHome()) {
                            actions.push('moveDude');
                        }
                        return actions;
                    },
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('Expected the selected dudes');
                        }
                        const selectedCards = cards.map(requireDude);
                        if (this.game.shootout) {
                            this.game.promptForYesNo(player, {
                                title: 'Do you want to boot selected dudes?',
                                onYes: player => {
                                    this.flightOfSelectedDudes(player, selectedCards, true, context);
                                },
                                onNo: player => {
                                    this.flightOfSelectedDudes(player, selectedCards, false, context);
                                }
                            });
                        }
                        else {
                            this.flightOfSelectedDudes(player, selectedCards, false, context);
                        }
                        return true;
                    },
                    source: this
                });
            }
        });
    }
    flightOfSelectedDudes(player: Player, dudes: DudeCard[], boot: boolean, context: ScriptContext) {
        dudes.forEach(dude => {
            const homeUuid = dude.controller.requireOutfit().uuid;
            this.game.resolveGameAction(GameActions.moveDude({ card: dude, targetUuid: homeUuid }), context).thenExecute(() => {
                this.game.resolveGameAction(GameActions.removeFromPosse({ card: dude }), context);
            });
            if (boot) {
                this.game.resolveGameAction(GameActions.bootCard({ card: dude }), context);
            }
        });
        const bootText = boot ? ' and boot them' : '';
        this.game.addMessage('{0} uses {1} and selects {2} to move them home{3}', player, this, dudes, bootText);
    }
}
export = FlightOfTheLepus;
