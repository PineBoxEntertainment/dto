import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class JoanMcGruder extends DudeCard {
    static code = '22021';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.game.shootout.isInShootoutRounds && this.isParticipating(),
            match: this,
            effect: [
                ability.effects.dynamicBullets(() => this.dudesInJoansPosse() * -1),
                ability.effects.cannotLeaveShootout(),
                ability.effects.cannotBeSentHome('any', () => this.isParticipating())
            ]
        });
        this.persistentEffect({
            targetController: 'opponent',
            condition: () => true,
            match: card => card.location === 'play area' && isDudeCard(card) &&
                card.bounty <= Number(card.influence),
            effect: [
                ability.effects.cannotBeAffected('opponent', context => context.ability && context.ability.card &&
                    context.ability.isCardAbility() && this.equals(context.ability.card.parent))
            ]
        });
    }
    dudesInJoansPosse() {
        if(!this.game.shootout) {
            return 0;
        }
        const joansPosse = this.game.shootout.getPosseByPlayer(this.controller);
        return joansPosse ? joansPosse.getDudes().length - 1 : 0;
    }
}
export = JoanMcGruder;
