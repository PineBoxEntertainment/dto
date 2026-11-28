import { findOpponent, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class RattlerYoungUn extends DudeCard {
    static code = '24094';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isAtDeed(),
            match: this,
            effect: ability.effects.determineControlByBullets()
        });
        this.action({
            title: 'Shootout: Rattler Young \'Un',
            playType: ['shootout'],
            ifCondition: () => {
                if (!this.game.shootout) {
                    return false;
                }
                const ruckusOppPosse = this.game.shootout.getPosseByPlayer(findOpponent(this.controller));
                if (!ruckusOppPosse) {
                    return false;
                }
                return this.isParticipating() && ruckusOppPosse.getDudes().length === 1;
            },
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it does not have any effect because there is more than one dude in opposing posse', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to make him a stud', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setAsStud()
                }));
            }
        });
    }
}
export = RattlerYoungUn;
