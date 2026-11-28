import { requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class HowlingHowellMelton extends DudeCard {
    static code = '25007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Call out a dude',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select Dude to call out',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.canBeCalledOut() && card.isInSameLocation(this))
                },
                cardType: ['dude'],
                gameAction: 'callout'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                let canReject = false;
                if (chosenTarget.controller.getSpendableGhostRock() > 0) {
                    this.game.promptForYesNo(chosenTarget.controller, {
                        title: 'Do you want to pay 1 GR to be able to refuse call out?',
                        onYes: player => {
                            player.spendGhostRock(1);
                            canReject = true;
                        },
                        source: this
                    });
                }
                this.game.queueSimpleStep(() => {
                    this.game.resolveGameAction(GameActions.callOut({ caller: this, callee: chosenTarget, canReject }), context).thenExecute(() => {
                        const rejectText = canReject ? 'who paid 1 GR to be able to reject' : '';
                        this.game.addMessage('{0} uses {1} to call out {2} {3}', context.player, this, chosenTarget, rejectText);
                        let dudeAced = false;
                        const dudeAceEventHandler = (event: import('../../types/gameEvents.js').CardScriptEvent<'onCardAced'>) => {
                            if (isDudeCard(event.card) && event.fromPosse) {
                                dudeAced = true;
                            }
                        };
                        this.game.once('onCardAced', dudeAceEventHandler);
                        const casualtyEventHandler = () => {
                            this.game.resolveGameAction(GameActions.decreaseCasualties({ player: context.player, amount: 2 }), context);
                            this.game.resolveGameAction(GameActions.decreaseCasualties({ player: chosenTarget.controller, amount: 2 }), context);
                            this.game.addMessage('{0} uses {1} to call out {2} {3}', context.player, this, chosenTarget, rejectText);
                        };
                        this.game.once('onShootoutCasualtiesStepStarted', casualtyEventHandler);
                        this.game.once('onShootoutPhaseStarted', () => {
                            this.lastingEffect(resolvedAbility, ability => ({
                                until: {
                                    onShootoutPhaseFinished: () => true
                                },
                                match: requireShootout(this.game),
                                effect: ability.effects.cannotBringDudesIntoPosseByShootout()
                            }));
                            this.lastingEffect(resolvedAbility, ability => ({
                                until: {
                                    onShootoutPossesGathered: () => true,
                                    onShootoutPhaseFinished: () => true,
                                    onDudeRejectedCallOut: () => true
                                },
                                match: this.game.getPlayers(),
                                effect: ability.effects.otherDudesCannotJoin()
                            }));
                        });
                        this.game.once('onShootoutRoundFinished', () => {
                            this.game.removeListener('onCardAced', dudeAceEventHandler);
                            this.game.removeListener('onShootoutCasualtiesStepStarted', casualtyEventHandler);
                            if (!dudeAced && requireShootout(this.game).winner) {
                                this.game.addMessage('{0} gets 2 GR because he is winner of {1}\'s shootout and no dudes were aced', requireShootout(this.game).winner, this);
                                requireShootout(this.game).winner?.modifyGhostRock(2);
                            }
                            requireShootout(this.game).cancelled = true;
                        });
                    });
                });
            }
        });
    }
}
export = HowlingHowellMelton;
