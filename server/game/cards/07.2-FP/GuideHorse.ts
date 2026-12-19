import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
class GuideHorse extends GoodsCard {
    static code = '12015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            message: context => this.game.addMessage('{0} uses {1} to have {2} move to town square', context.player, this, this.parent),
            handler: context => {
                this.game.resolveGameAction(GameActions.moveDude({ card: requireDude(this.parent), targetUuid: this.game.townsquare.uuid }), context);
            }
        });
    }
}
export = GuideHorse;
