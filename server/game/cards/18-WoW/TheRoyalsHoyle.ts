import { requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class TheRoyalsHoyle extends GoodsCard {
    static code = '26043';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({ title: 'Cheatin\' Resolution: Discard and prevent a casualty', playType: 'cheatin resolution', cost: ability.costs.bootSelf(),
            handler: context => {
                requireOpponent(context.player).discardFromHand(1, () => true, { title: this.title, required: true }, context);
                if(this.game.shootout) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({ player: context.player, amount: 1 }), context);
                }
                if(this.parent?.hasKeyword('Huckster')) {
                    this.game.resolveGameAction(GameActions.drawCards({ player: context.player, amount: 1 }), context);
                }
            }
        });
    }
}
export = TheRoyalsHoyle;
