import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class JacquelineIsham2 extends DudeCard {
    static code = '24103';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDudeJoinedPosse: event => !event.leaderPosse && this.equals(event.card)
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.untilEndOfShootoutPhase(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setAsStud()
                }));
            }
        });
    }
}
export = JacquelineIsham2;
