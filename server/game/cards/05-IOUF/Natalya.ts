import { requireCard } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class Natalya extends DudeCard {
    static code = '09008';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onPhaseStarted: event => event.phase === PhaseNames.Upkeep &&
                    this.location === 'play area' &&
                    this.locationCard.getType() === 'deed' &&
                    this.controller.ghostrock < Number(this.game.getPlayers().find(player => player === this.controller.getOpponent())?.ghostrock)
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.untilEndOfPhase(resolvedAbility, ability => ({
                    match: requireCard(this.locationCard),
                    effect: ability.effects.productionToBeReceivedBy(context.player)
                }), PhaseNames.Upkeep);
            }
        });
    }
}
export = Natalya;
