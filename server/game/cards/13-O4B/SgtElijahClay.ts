import { findOpponent, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class SgtElijahClay extends DudeCard {
    static code = '21025';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onCardAbilityResolved: event => this.isParticipating() &&
                    event.ability.playTypePlayed() === 'shootout' &&
                    this.oppPosseCondition(),
                onPassAction: event => this.isParticipating() &&
                    event.playWindow.name === 'shootout plays' &&
                    this.oppPosseCondition()
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPhaseFinished: () => true
                    },
                    condition: () => this.isParticipating(),
                    match: card => card === this,
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.setMinBullets(3)
                    ]
                }));
            }
        });
    }
    oppPosseCondition() {
        if (!this.game.shootout) {
            return false;
        }
        const opp = findOpponent(this.controller);
        const playerPosseDudes = this.game.shootout.getPosseByPlayer(opp)?.getDudes() ?? [];
        const oppPosseBullets = playerPosseDudes.reduce((memo, dude) => memo + Number(dude.bullets), 0);
        const oppPosseBounty = playerPosseDudes.reduce((memo, dude) => memo + dude.bounty, 0);
        return oppPosseBounty > oppPosseBullets;
    }
}
export = SgtElijahClay;
