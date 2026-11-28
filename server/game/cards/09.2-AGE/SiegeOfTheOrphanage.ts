import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class SiegeOfTheOrphanage extends ActionCard {
    static code = '16019';
    setupCardAbilities() {
        this.action({
            title: 'Siege of the Orphanage',
            playType: ['shootout'],
            message: context => {
                const shootoutLoc = this.game.getShootoutLocationCard();
                const locationOwner = this.game.getPlayers().find(player => player === shootoutLoc.owner);
                if (!locationOwner) {
                    this.game.addMessage('{0} uses {1}, but there is no owner of the {2} thus it has no effect', context.player, this, shootoutLoc);
                }
                else {
                    this.game.addMessage('{0} uses {1} to make all {2}\'s dudes at {3} studs. Those dudes cannot flee the shootout ' +
                        'and {2} suffers one less casualty each round', context.player, this, shootoutLoc.owner, shootoutLoc);
                }
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const shootoutLoc = this.game.getShootoutLocationCard();
                const locationOwner = this.game.getPlayers().find(player => player === shootoutLoc.owner);
                if (!locationOwner) {
                    return;
                }
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireShootout(this.game).getPosseByPlayer(locationOwner)?.getDudes() || [],
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.cannotFlee()
                    ]
                }));
                const eventHandler = () => {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({
                        player: this.owner,
                        amount: 1
                    }), context);
                };
                this.game.on('onShootoutCasualtiesStepStarted', eventHandler);
                this.game.once('onShootoutPhaseFinished', () => {
                    this.game.removeListener('onShootoutCasualtiesStepStarted', eventHandler);
                });
            }
        });
    }
}
export = SiegeOfTheOrphanage;
