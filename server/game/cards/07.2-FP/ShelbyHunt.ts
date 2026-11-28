import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class ShelbyHunt extends DudeCard {
    static code = '12010';
    setupCardAbilities() {
        this.action({
            title: 'Shelby Hunt',
            playType: 'shootout',
            ifCondition: () => this.opposingPosseContainsDudeWithHigherBullets(),
            message: context => this.game.addMessage('{0} uses {1} to give him +1 bullets, make him a stud and he cannot be chosen or affected by their opponent\'s abilities', context.player, this),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but there are no opposing dudes with higher bullets', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: [
                        ability.effects.modifyBullets(1),
                        ability.effects.setAsStud(),
                        ability.effects.cannotBeAffectedByShootout('opponent')
                    ]
                }));
            }
        });
    }
    opposingPosseContainsDudeWithHigherBullets() {
        if (!this.game.shootout) {
            return false;
        }
        const oppPosse = this.game.shootout.getPosseByPlayer(this.game.getPlayers().find(player => player === this.controller.getOpponent()));
        if (!oppPosse) {
            return false;
        }
        return oppPosse.getDudes(dude => Number(dude.bullets) > Number(this.bullets)).length > 0;
    }
}
export = ShelbyHunt;
