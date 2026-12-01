import { requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
class LadyLuck extends ActionCard {
    static code = '01107';
    setupCardAbilities() {
        this.action({
            title: 'Lady Luck',
            playType: ['noon'],
            message: context => this.game.addMessage('{0} plays {1}', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.untilEndOfPhase(resolvedAbility, ability => ({
                    match: context.player,
                    effect: ability.effects.modifyNightfallDiscard(54)
                }), PhaseNames.Nightfall);
            }
        });
    }
}
export = LadyLuck;
