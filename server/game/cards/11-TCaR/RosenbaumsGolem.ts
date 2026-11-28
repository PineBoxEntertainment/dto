import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class RosenbaumsGolem extends DudeCard {
    static code = '19010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Rosenbaum\'s Golem',
            cost: ability.costs.bootSelf(),
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    context.game.promptForYesNo(context.player, {
                        title: 'Do you want to give ' + chosenTarget.title + ' +5 value?',
                        onYes: () => {
                            this.applyAbilityEffect(resolvedAbility, ability => ({
                                match: chosenTarget,
                                effect: [
                                    ability.effects.modifyValue(5)
                                ]
                            }));
                            this.game.addMessage('{0} uses {1} to give {2} +5 value', context.player, this, chosenTarget);
                            this.unbootTargetifGritOver11(context);
                        },
                        onNo: () => this.unbootTargetifGritOver11(context)
                    });
                });
            }
        });
    }
    unbootTargetifGritOver11(context: ScriptContext) {
        if (Number(requireDude(context.target).getGrit(context)) >= 11) {
            requireAbility(context).selectAnotherTarget(context.player, context, {
                activePromptTitle: 'Select your dude',
                cardCondition: {
                    condition: card => isDudeCard(card) && (card.controller === this.controller && card !== this),
                    location: 'play area'
                },
                cardType: 'dude',
                gameAction: 'unboot',
                onSelect: (player, card) => {
                    const selectedCard = requireDude(card);
                    this.game.resolveGameAction(GameActions.unbootCard({ card: selectedCard }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to unboot {2}', player, this, selectedCard);
                    });
                    return true;
                },
                source: this
            });
        }
    }
}
export = RosenbaumsGolem;
