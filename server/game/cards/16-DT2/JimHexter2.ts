import { requireOpponent, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class JimHexter2 extends DudeCard {
    static code = '24023';
    setupCardAbilities() {
        this.action({
            title: 'Jim Hexter',
            playType: ['shootout'],
            repeatable: true,
            limit: 1,
            condition: () => this.controller.getSpendableGhostRock() > 0,
            message: context => this.game.addMessage('{0} uses {1} to pay {2} 1 GR to make him a stud', context.player, this, context.player.getOpponent()),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.transferGhostRock({ from: context.player, to: requireOpponent(context.player), amount: 1 });
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setAsStud()
                }));
            }
        });
    }
}
export = JimHexter2;
