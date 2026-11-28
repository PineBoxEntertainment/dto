import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import { requireOpponent } from '../../types/cardScripts.js';
class ForceField extends GoodsCard {
    static code = '01092';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Force Field',
            playType: ['resolution'],
            condition: () => this.getDiffInRanks() > 0,
            cost: ability.costs.payXGhostRock(() => 1, () => this.getDiffInRanks()),
            repeatable: true,
            handler: context => {
                if (context.player.modifyRank(Number(context.grCost), context)) {
                    this.game.addMessage('{0} uses {1} to raise their hand rank by {2}; Current rank is {3}', context.player, this, context.grCost, this.controller.getTotalRank());
                }
            }
        });
    }
    getDiffInRanks() {
        if (this.game.getNumberOfPlayers() === 1) {
            return 0;
        }
        return requireOpponent(this.controller).getTotalRank() - this.controller.getTotalRank();
    }
}
export = ForceField;
