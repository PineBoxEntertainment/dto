import { requireDude, requireOpponent, requireShootout, requireContext, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class FrontierFeud extends ActionCard {
    static code = '22055';
    declare private abilityContext?: DudeScriptContext;
    setupCardAbilities() {
        this.action({
            title: 'Noon: Frontier Feud',
            playType: ['noon'],
            condition: () => this.game.getNumberOfPlayers() > 1,
            target: {
                activePromptTitle: 'Select your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    booted: false,
                    condition: card => isDudeCard(card) && (!card.isInOutOfTown() &&
                        !card.isInTownSquare())
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.abilityContext = Object.assign(context, { target: chosenTarget });
                this.game.resolveGameAction(GameActions.moveDude({
                    card: chosenTarget,
                    targetUuid: this.game.townsquare.uuid,
                    options: {
                        needToBoot: true
                    }
                }), context).thenExecute(() => {
                    this.game.promptWithMenu(requireOpponent(context.player), this, {
                        activePrompt: {
                            menuTitle: 'Make your choice',
                            buttons: [
                                { text: `Give 1 CP to ${chosenTarget.title}`, method: 'giveCP' },
                                {
                                    text: `Call out ${chosenTarget.title}`,
                                    method: 'calloutFeud',
                                    disabled: this.isCalloutDisabled(requireOpponent(context.player))
                                }
                            ]
                        },
                        source: this
                    });
                });
            }
        });
    }
    isCalloutDisabled(player: Player) {
        const intownDudes = player.cardsInPlay.filter(card => isDudeCard(card) &&
            !card.locationCard.isOutOfTown() && !card.isInTownSquare());
        return intownDudes.every(dude => !dude.allowGameAction('moveDude', this.abilityContext));
    }
    giveCP() {
        requireContext(this.abilityContext).target.modifyControl(1);
        this.game.addMessage('{0} uses {1} and moves {2} to Town Square booted to give them 1 CP', requireContext(this.abilityContext).player, this, requireContext(this.abilityContext).target);
        return true;
    }
    calloutFeud() {
        const opponent = requireOpponent(requireContext(this.abilityContext).player);
        requireAbility(requireContext(this.abilityContext)).selectAnotherTarget(opponent, requireContext(this.abilityContext), {
            activePromptTitle: 'Select a dude for call out',
            waitingPromptTitle: 'Waiting for opponent to select dude',
            cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                card.controller !== this.owner &&
                !card.isInOutOfTown() &&
                !card.isInTownSquare()),
            cardType: 'dude',
            gameAction: 'moveDude',
            onSelect: (player, oppDude) => {
                const selectedOppDude = requireDude(oppDude);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: selectedOppDude,
                    targetUuid: this.game.townsquare.uuid
                }), this.abilityContext).thenExecute(() => {
                    this.lastingEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                        until: {
                            onShootoutPossesGathered: () => true,
                            onShootoutPhaseFinished: () => true,
                            onDudeRejectedCallOut: () => true
                        },
                        match: this.game.getPlayers(),
                        effect: ability.effects.otherDudesCannotJoin()
                    }));
                    this.game.resolveGameAction(GameActions.callOut({
                        caller: selectedOppDude,
                        callee: requireContext(this.abilityContext).target
                    }), this.abilityContext).thenExecute(() => {
                        this.game.once('onShootoutPhaseStarted', () => {
                            this.lastingEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                                until: {
                                    onShootoutPhaseFinished: () => true
                                },
                                match: requireShootout(this.game),
                                effect: ability.effects.cannotBringDudesIntoPosseByShootout()
                            }));
                        });
                        this.game.addMessage('{0} uses {1} and boots {2} to move them and {3} to Town Square and start a Shootout', requireContext(this.abilityContext).player, this, requireContext(this.abilityContext).target, selectedOppDude);
                    });
                });
                return true;
            },
            source: this
        });
        return true;
    }
}
export = FrontierFeud;
