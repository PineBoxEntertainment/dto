import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class Lethargy extends SpellCard {
    static code = '22045';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Lethargy',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    booted: false,
                    condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation))
                },
                cardType: ['dude']
            },
            difficulty: context => {
                const chosenTarget = requireDude(context.target);
                return Number(chosenTarget.getGrit(context));
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.addMessage('{0} uses {1} to prevent {2}\'s unboot at Nightfall unless their controller pays 1 GR', context.player, this, chosenTarget);
                this.game.once('onNightfallUnbooting', () => {
                    if (chosenTarget.booted && chosenTarget.controller !== context.player) {
                        if (chosenTarget.controller.getSpendableGhostRock() > 0) {
                            this.game.promptForYesNo(chosenTarget.controller, {
                                title: `Do you want to pay 1 GR to have ${chosenTarget.title} unbooted?`,
                                onYes: player => {
                                    player.spendGhostRock(1);
                                    this.game.addMessage('{0} pays 1 GR to remove {1} from {2} who can unboot at Nightfall', chosenTarget.controller, this, chosenTarget);
                                },
                                onNo: player => {
                                    this.untilEndOfRound(resolvedAbility, ability => ({
                                        match: chosenTarget,
                                        effect: ability.effects.doesNotUnbootAtNightfall()
                                    }));
                                    this.game.addMessage('{0} does not want to pay 1 GR to remove {1}, therefore {2} does not unboot at Nightfall', player, this, chosenTarget);
                                }
                            });
                        }
                        else {
                            this.untilEndOfRound(resolvedAbility, ability => ({
                                match: chosenTarget,
                                effect: ability.effects.doesNotUnbootAtNightfall()
                            }));
                            this.game.addMessage('{0} cannot pay 1 GR, therefore {2} does not unboot at Nightfall due to {3}', chosenTarget.controller, chosenTarget, this);
                        }
                    }
                });
            },
        });
    }
}
export = Lethargy;
