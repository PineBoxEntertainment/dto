import { requireDude, requireContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class BuffaloRifle2 extends GoodsCard {
    static code = '24173';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Buffalo Rifle',
            playType: ['shootout:join'],
            cost: ability.costs.bootSelf(),
            actionContext: { card: this.parent, gameAction: 'joinPosse' },
            condition: () => this.game.shootout && this.game.shootout.shootoutLocation.isAdjacent(this.gamelocation),
            message: context => this.game.addMessage('{0} uses {1} to join {2} to their posse from an adjacent location', context.player, this, this.parent),
            handler: context => {
                this.game.resolveGameAction(GameActions.joinPosse({
                    card: requireDude(this.parent),
                    options: {
                        moveToPosse: false
                    }
                }), context);
            }
        });
    }
}
export = BuffaloRifle2;
