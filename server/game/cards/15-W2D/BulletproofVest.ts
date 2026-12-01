import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class BulletproofVest extends GoodsCard {
    static code = '23038';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: ability.effects.cannotBootToJoinFromAdjacent()
        });
        this.action({
            title: 'Resolution: Bulletproof Vest',
            playType: ['resolution'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand()
            ],
            handler: context => {
                this.game.resolveGameAction(GameActions.decreaseCasualties({
                    player: context.player,
                    amount: 1
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} and discards {2} to reduce their casualties by 1', context.player, this, context.costs.discardFromHand);
                });
            }
        });
    }
}
export = BulletproofVest;
