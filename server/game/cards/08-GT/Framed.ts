import { requireOpponent, type ScriptContext } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Framed extends ActionCard {
    static code = '14037';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Framed: Initial bounty',
            playType: ['noon'],
            cost: ability.costs.payGhostRock(context => Number(requireDude(context.target).influence), false, context => this.minOppInf(context)),
            target: {
                activePromptTitle: 'Select opposing dude to frame',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const vBoss = chosenTarget.controller;
                const bountify = () => this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to add 1 bounty to {2}', context.player, this, chosenTarget);
                });
                if (vBoss.getSpendableGhostRock() < 1) {
                    bountify();
                }
                else {
                    context.game.promptForYesNo(vBoss, {
                        title: `Do you want to pay 1 GR to ${context.player.name} and boot ${chosenTarget.title} to prevent 1 bounty?`,
                        onYes: () => {
                            this.game.transferGhostRock({
                                from: vBoss,
                                to: context.player,
                                amount: 1
                            });
                            if (chosenTarget.booted) {
                                this.game.addMessage('{0} uses {1} on {2}, {3} pays them 1 GR to prevent the bounty', context.player, this, chosenTarget, vBoss);
                            }
                            else {
                                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                                    this.game.addMessage('{0} uses {1} on {2}, {3} pays them 1 GR and boots {2} to prevent the bounty', context.player, this, chosenTarget, vBoss);
                                });
                            }
                        },
                        onNo: () => bountify(),
                        source: this
                    });
                }
            }
        });
        this.action({
            title: 'Framed: 3 more bounty',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select opposing wanted dude',
                cardCondition: { location: 'play area', controller: 'opponent', wanted: true },
                cardType: ['dude'],
                gameAction: ['addBounty']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2} to further increase their bounty by 3', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget, amount: 3 }), context);
            }
        });
    }
    minOppInf(context: ScriptContext): number {
        if (this.game.getNumberOfPlayers() === 1) {
            return 0;
        }
        return this.game.getDudesInPlay(requireOpponent(context.player)).reduce((minInf, dude) => {
            if (Number(dude.influence) > minInf) {
                return minInf;
            }
            return Number(dude.influence);
        }, 999);
    }
}
export = Framed;
