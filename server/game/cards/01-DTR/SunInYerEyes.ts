import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class SunInYerEyes extends ActionCard {
    static code = '01113';
    setupCardAbilities() {
        this.action({
            title: 'Sun in Yer Eyes',
            playType: 'shootout',
            target: {
                activePromptTitle: 'Select a dude who has sun in their eyes',
                cardCondition: { location: 'play area', participating: true, controller: 'opponent' },
                cardType: 'dude'
            },
            message: context => this.game.addMessage('{0} plays {1} on {2} to lower their bullets by 2 and make them a draw', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.setAsDraw(),
                        ability.effects.modifyBullets(-2)
                    ]
                }));
            }
        });
    }
}
export = SunInYerEyes;
