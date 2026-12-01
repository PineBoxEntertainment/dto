import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class HidingInTheShadows extends ActionCard {
    static code = '01118';
    setupCardAbilities() {
        this.action({
            title: 'Hiding in the Shadows',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select your dude to hide in shadows',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to hide {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: card => card === chosenTarget || ('parent' in card && card.parent === chosenTarget),
                    effect: [
                        ability.effects.cannotBeTargetedByShootout('opponent'),
                        ability.effects.cannotBeAffectedByShootout('opponent')
                    ]
                }));
            }
        });
    }
}
export = HidingInTheShadows;
