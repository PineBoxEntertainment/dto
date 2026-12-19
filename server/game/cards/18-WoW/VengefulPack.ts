import { requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class VengefulPack extends SpellCard {
    static code = '26049';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({ title: 'Resolution: Prepare a vengeful Gunslinger', playType: 'resolution', cost: ability.costs.bootSelf(), difficulty: 5,
            onSuccess: context => {
                const shootout = requireShootout(this.game), round = shootout.round;
                const discarded = (event: { card: unknown; isCasualty?: boolean }) => {
                    if(event.card !== this || !event.isCasualty || this.game.shootout !== shootout || shootout.round !== round) {
                        return;
                    }
                    this.game.removeListener('onCardDiscarded', discarded);
                    const gunslinger = context.player.placeToken('Gunslinger', shootout.gamelocation);
                    this.game.resolveGameAction(GameActions.joinPosse({ card: gunslinger, options: { moveToPosse: false } }), context);
                };
                this.game.on('onCardDiscarded', discarded);
                const cleanup = () => this.game.removeListener('onCardDiscarded', discarded);
                this.game.once('onShootoutRoundFinished', cleanup);
                this.game.once('onShootoutPhaseFinished', cleanup);
            }
        });
    }
}
export = VengefulPack;
