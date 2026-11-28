import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class JacquelineIsham extends DudeCard {
    static code = '07009';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Jacqueline Isham',
            when: {
                onDudeJoinedPosse: event => !event.leaderPosse && event.card === this
            },
            repeatable: true,
            message: context => this.game.addMessage('{0} uses {1} and makes her a stud', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setAsStud()
                }));
            },
        });
    }
}
export = JacquelineIsham;
