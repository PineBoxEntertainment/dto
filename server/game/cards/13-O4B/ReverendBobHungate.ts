import { requireOpponent, requireDude, requireAbility } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ReverendBobHungate extends DudeCard {
    static code = '21010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Reverend Bob Hungate',
            playType: ['resolution'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(context => Number(requireDude(context.target).influence), true, context => this.minInfInPosse(context))
            ],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true,
                    condition: (card, context) => context.player.getSpendableGhostRock({
                        activePlayer: context.player,
                        context
                    }) >= Number(requireDude(card).influence)
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.cannotBeChosenAsCasualty()
                }));
                resolvedAbility.selectAnotherTarget(requireOpponent(context.player), context, {
                    activePromptTitle: 'Choose a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === context.player.getOpponent() &&
                        card.isParticipating()),
                    cardType: 'dude',
                    onSelect: (player, oppDude) => {
                        const selectedOppDude = requireDude(oppDude);
                        this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                            match: selectedOppDude,
                            effect: ability.effects.cannotBeChosenAsCasualty()
                        }));
                        this.game.addMessage('{0} uses {1} and pays {2} GR to {3} to prevent {4} and {5} from being chosen as casualties', context.player, this, chosenTarget.influence, player, chosenTarget, selectedOppDude);
                        return true;
                    },
                    onCancel: player => {
                        this.game.addMessage('{0} uses {1} and pays {2} GR to {3} to prevent {4} from being chosen as casualty, ' +
                            'but {3} cancelled their selection', context.player, this, chosenTarget.influence, player, chosenTarget);
                    },
                    source: this
                });
            }
        });
    }
    minInfInPosse(context: ScriptContext) {
        if (!this.game.shootout) {
            return 0;
        }
        const posse = this.game.shootout.getPosseByPlayer(context.player);
        if (!posse) {
            return 0;
        }
        return posse.getDudes().reduce((minInf, dude) => {
            if (Number(dude.influence) > minInf) {
                return minInf;
            }
            return Number(dude.influence);
        }, 999);
    }
}
export = ReverendBobHungate;
