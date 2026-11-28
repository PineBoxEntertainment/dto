import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import type { GhostRockSpend } from '../../types/ghostRock.js';
class JamesGhetty extends DudeCard {
    static code = '01028';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout,
            match: this,
            effect: ability.effects.canSpendGhostRock(spendParams => spendParams.activePlayer === this.controller && this.isShootoutAbility(spendParams))
        });
        this.traitReaction({
            when: {
                onDudeJoinedPosse: event => event.card === this
            },
            handler: () => {
                this.ghostrock = 4;
                this.game.onceConditional('onShootoutPhaseFinished', {}, () => this.ghostrock = 0);
            }
        });
    }
    isShootoutAbility(spendParams: Partial<GhostRockSpend>) {
        const context = spendParams.context;
        if (typeof context !== 'object' || context === null || !('ability' in context)) {
            return false;
        }
        const ability = context.ability;
        if (typeof ability !== 'object' || ability === null || !('playTypePlayed' in ability) || typeof ability.playTypePlayed !== 'function') {
            return false;
        }
        return ability.playTypePlayed(context) === 'shootout';
    }
}
export = JamesGhetty;
