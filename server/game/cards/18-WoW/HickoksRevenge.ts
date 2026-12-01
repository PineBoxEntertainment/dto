import { requireAbility, requireOpponent, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import ActionCard = require('../../actioncard.js');
class HickoksRevenge extends ActionCard {
    static code = '26052';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({ location: 'any', match: this.controller, condition: () => ['hand', 'being played'].includes(this.location || '') && this.game.shootout && requireOpponent(this.controller).getHandRank()?.rank === 11,
            effect: ability.effects.reduceSelfCost('play', 2) });
        this.action({ title: 'Resolution: Hickok\'s Revenge', playType: 'resolution',
            handler: context => {
                const shootout = requireShootout(this.game), gunslinger = context.player.placeToken('Gunslinger', shootout.gamelocation);
                this.game.resolveGameAction(GameActions.joinPosse({ card: gunslinger, options: { moveToPosse: false } }), context);
                if(requireOpponent(context.player).getHandRank()?.rank === 11) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({ player: context.player, amount: 3 }), context);
                    this.applyAbilityEffect(requireAbility(context), ability => ({ match: gunslinger, effect: ability.effects.modifyBullets(2) }));
                }
            }
        });
    }
}
export = HickoksRevenge;
