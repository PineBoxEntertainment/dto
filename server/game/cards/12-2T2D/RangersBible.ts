import { requireDude, requireContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class RangersBible extends GoodsCard {
    static code = '20041';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Cheatin\' Resolution: Ranger\'s Bible',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            choosePlayer: true,
            ifCondition: context => this.game.shootout && !context.player.isCheatin(),
            ifFailMessage: context => {
                if (!this.game.shootout) {
                    this.game.addMessage('{0} uses {1}, but it does not have any effect because it is not shootout', context.player, this);
                }
                else {
                    this.game.addMessage('{0} uses {1}, but it does not have any effect because {0} is cheatin\'', context.player, this);
                }
            },
            handler: context => {
                const parentInf = Number(requireDude(this.parent).influence) > 4 ? 4 : Number(requireDude(this.parent).influence);
                if (requireContext(context.chosenPlayer).modifyRank(-1 * parentInf, context)) {
                    this.game.addMessage('{0} uses {1} to lower {2}\'s hand rank by {3}', context.player, this, context.chosenPlayer, Number(requireDude(this.parent).influence) > 4 ? 4 : Number(requireDude(this.parent).influence));
                }
            }
        });
    }
}
export = RangersBible;
