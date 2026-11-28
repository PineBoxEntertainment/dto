import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class YanLisTailoring extends DeedCard {
    static code = '01060';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Yan Li\'s Tailoring',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to raise influence',
                cardCondition: { location: 'play area' },
                cardType: ['dude'],
                gameAction: ['increaseInfluence']
            },
            message: context => this.game.addMessage('{0} uses {1} to raise influence for {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyInfluence(1)
                }));
            }
        });
    }
}
export = YanLisTailoring;
