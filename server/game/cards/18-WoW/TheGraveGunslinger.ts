import AbilityDsl = require('../../abilitydsl.js');
import { requireShootout } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import TheGhostlyGun = require('../01-DTR/TheGhostlyGun.js');
class TheGraveGunslinger extends TheGhostlyGun {
    static code = '26010';
    setupCardAbilities(ability = AbilityDsl) {
        super.setupCardAbilities();
        // The Ghostly Gun has the same draw-hand ability, without this printing's boot cost.
        this.abilities.actions[0].title = 'Resolution: The Grave Gunslinger';
        this.abilities.actions[0].cost.push(ability.costs.bootSelf());
        this.playAction({
            title: 'Shootout: Play The Grave Gunslinger', playType: 'shootout',
            condition: context => this.location === 'hand' && !!this.game.shootout && !!this.game.shootout.getPosseByPlayer(context.player) &&
                context.player.canPutIntoPlay(this, { playingType: 'play' }),
            cost: ability.costs.payReduceableGRCost('play'),
            handler: context => this.game.resolveGameAction(GameActions.putIntoPlay({ card: this, player: context.player,
                params: { playingType: 'ability', targetLocationUuid: requireShootout(this.game).gamelocation, booted: true, context }
            }), context).thenExecute(event => {
                if(!event.isNull()) {
                    this.game.resolveGameAction(GameActions.joinPosse({ card: this }), context);
                }
            })
        });
    }
}
export = TheGraveGunslinger;
