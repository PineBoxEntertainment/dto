import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class SecuredStockyard extends DeedCard {
    static code = '07011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Secured Stockyard',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to gain a GR', context.player, this),
            handler: context => {
                context.player.modifyGhostRock(1);
            }
        });
    }
}
export = SecuredStockyard;
