import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class ClantonRanch extends DeedCard {
    static code = '20032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Clanton Ranch',
            playType: ['noon'],
            condition: () => !this.controller.firstPlayer,
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to gain 1 GR', context.player, this),
            handler: context => {
                context.player.modifyGhostRock(1);
            }
        });
    }
}
export = ClantonRanch;
