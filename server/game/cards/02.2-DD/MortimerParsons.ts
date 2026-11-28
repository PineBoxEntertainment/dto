import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class MortimerParsons extends DudeCard {
    static code = '03003';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: event => event.shootout && this.isParticipating() && this.controller.isCheatin()
            },
            message: context => this.game.addMessage('{0}\'s cheatin\' hand sends {1} home booted and reduces his influence to 0', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const shootout = requireShootout(this.game);
                if (Number(this.influence) > 0) {
                    this.untilEndOfRound(resolvedAbility, ability => ({
                        match: this,
                        effect: ability.effects.setInfluence(0)
                    }));
                }
                shootout.sendHome(this, context);
                if (shootout.checkEndCondition()) {
                    shootout.cancelStep();
                }
            }
        });
    }
}
export = MortimerParsons;
