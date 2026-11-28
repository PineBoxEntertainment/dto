import { requireContext } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class ItsNotWhatYouKnow extends ActionCard {
    static code = '03021';
    setupCardAbilities() {
        this.action({
            title: 'Resolution: Lower hand by 1 rank',
            playType: ['resolution'],
            choosePlayer: true,
            handler: context => {
                if (requireContext(context.chosenPlayer).modifyRank(-1, context)) {
                    this.game.addMessage('{0} uses {1} to lower {2}\'s draw hand by 1 rank; Current rank is {3}', context.player, this, context.chosenPlayer, requireContext(context.chosenPlayer).getTotalRank());
                }
            }
        });
        this.action({
            title: 'Cheatin\' Resolution: Lower hand by 4 ranks',
            playType: ['cheatin resolution'],
            choosePlayer: true,
            handler: context => {
                if (requireContext(context.chosenPlayer).modifyRank(-4, context)) {
                    this.game.addMessage('{0} uses {1} to lower {2}\'s draw hand by 4 ranks; Current rank is {3}', context.player, this, context.chosenPlayer, requireContext(context.chosenPlayer).getTotalRank());
                }
            }
        });
    }
}
export = ItsNotWhatYouKnow;
