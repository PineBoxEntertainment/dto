import { requireOpponent } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class JimHexter extends DudeCard {
    static code = '16002';
    setupCardAbilities() {
        this.action({
            title: 'Jim Hexter',
            playType: ['shootout'],
            condition: () => this.controller.getSpendableGhostRock() > 0,
            message: context => this.game.addMessage('{0} uses {1} to pay {2} 1 GR to make him a stud', context.player, this, requireOpponent(context.player)),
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
export = JimHexter;
