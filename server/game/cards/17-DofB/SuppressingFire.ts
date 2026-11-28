import { requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class SuppressingFire extends ActionCard {
    static code = '25055';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Make dude a draw',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Select opposing dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    booted: true,
                    participating: true
                },
                cardType: ['dude'],
                gameAction: 'setAsDraw'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to make {2} a draw', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.setAsDraw()
                    ]
                }));
            }
        });
        this.action({
            title: 'Make dude a stud',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.controller.equals(this.controller) &&
                card.isParticipating() &&
                isDudeCard(card) || card.hasKeyword('Weapon')),
            message: context => this.game.addMessage('{0} uses {1} and boots {2} to make {3} a stud', context.player, this, context.costs.boot, isDudeCard(context.costs.boot) ? context.costs.boot : requireCard(context.costs.boot).parent),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(isDudeCard(context.costs.boot) ? context.costs.boot : requireCard(context.costs.boot).parent),
                    effect: [
                        ability.effects.setAsStud()
                    ]
                }));
            }
        });
    }
}
export = SuppressingFire;
