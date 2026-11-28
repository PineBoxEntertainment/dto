import { requireContext } from '../../types/cardScripts.js';
import { requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class ShaneGravesSecurity extends DeedCard {
    static code = '06010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shane & Graves Security',
            playType: ['shootout:join'],
            cost: ability.costs.bootSelf(),
            condition: () => this.game.getShootoutLocationCard().getType() === 'deed' &&
                (this.game.getShootoutLocationCard() === this ||
                    this.game.getShootoutGameLocation().isAdjacent(this.uuid)),
            handler: context => {
                let token = context.player.placeToken('Gunslinger', requireContext(this.game.getShootoutLocationCard().uuid));
                this.game.resolveGameAction(GameActions.joinPosse({ card: token }), context);
                this.game.addMessage('{0} uses {1} to call a {2} into the shootout', context.player, this, token);
            }
        });
    }
}
export = ShaneGravesSecurity;
