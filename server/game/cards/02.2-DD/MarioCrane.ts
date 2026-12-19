import { requireDude, requireOpponent } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class MarioCrane extends DudeCard {
    static code = '03010';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: event => event.shootout && this.isParticipating() && !this.controller.isCheatin()
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    match: this,
                    effect: ability.effects.cannotBeChosenAsCasualty(this, card => requireOpponent(requireDude(card).controller).getTotalRank() - requireDude(card).controller.getTotalRank() < 3)
                }));
            }
        });
    }
}
export = MarioCrane;
