import { requireShootout, requireOpponent } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class LucindaLucyClover extends DudeCard {
    static code = '01015';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: event => event.shootout && this.isParticipating() && this.controller.getOpponent().isCheatin()
            },
            message: context => this.game.addMessage('{0}\'s dudes in posse have their bounty increased thanks to {1}', context.player.getOpponent(), this),
            handler: context => {
                const shootout = requireShootout(this.game);
                const posseOpposingLucy = shootout.getPosseByPlayer(requireOpponent(this.controller));
                if(posseOpposingLucy) {
                    posseOpposingLucy.actOnPosse(dude => this.game.resolveGameAction(GameActions.addBounty({ card: dude }), context));
                }
            }
        });
    }
}
export = LucindaLucyClover;
