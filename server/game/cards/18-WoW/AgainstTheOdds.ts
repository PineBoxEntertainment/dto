import { requireAbility, requireOpponent, requireShootout } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class AgainstTheOdds extends ActionCard {
    static code = '26059';
    setupCardAbilities() {
        this.action({ title: 'Shootout: Against the Odds', playType: 'shootout',
            handler: context => {
                const shootout = requireShootout(this.game), round = shootout.round;
                const reveal = () => {
                    if(this.game.shootout === shootout && shootout.round === round && shootout.getPosseSize(requireOpponent(context.player)) > shootout.getPosseSize(context.player)) {
                        this.untilEndOfShootoutRound(requireAbility(context), ability => ({ match: context.player, effect: ability.effects.modifyHandRankMod(1) }));
                    }
                };
                this.game.once('onDrawHandsRevealed', reveal);
                const cleanup = () => this.game.removeListener('onDrawHandsRevealed', reveal);
                this.game.once('onShootoutRoundFinished', cleanup);
                this.game.once('onShootoutPhaseFinished', cleanup);
            }
        });
    }
}
export = AgainstTheOdds;
