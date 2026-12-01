import { requireOpponent, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');

class LogoMatic extends GoodsCard {
    static code = '26040';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Log-o-Matic',
            playType: 'shootout',
            condition: () => requireShootout(this.game).round > 1,
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.game.resolveGameAction(GameActions.increaseCasualties({ player: requireOpponent(this.controller), amount: 1 }), context)
                    .thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to increase {2}\'s casualties by 1 this round.',
                            context.player, this, requireOpponent(this.controller));
                    });
            }
        });
    }
}

export = LogoMatic;
