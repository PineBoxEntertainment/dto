import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class CheatinVarmint extends ActionCard {
    static code = '01129';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Lower hand by 2 ranks',
            playType: ['resolution'],
            choosePlayer: true,
            cost: ability.costs.payGhostRock(5),
            handler: context => {
                const chosenPlayer = context.chosenPlayer;
                if (!chosenPlayer) {
                    throw new TypeError('A chosen player is required');
                }
                if (chosenPlayer.modifyRank(-2, context)) {
                    this.game.addMessage('{0} uses {1} and pays 5 GR to lower {2}\'s draw hand by 2 ranks. Current rank is {3}', context.player, this, chosenPlayer, chosenPlayer.getTotalRank());
                }
            }
        });
        this.action({
            title: 'Cheatin\' Resolution: Lower hand by 2 ranks',
            playType: ['cheatin resolution'],
            choosePlayer: true,
            handler: context => {
                const chosenPlayer = context.chosenPlayer;
                if (!chosenPlayer) {
                    throw new TypeError('A chosen player is required');
                }
                if (chosenPlayer.modifyRank(-2, context)) {
                    this.game.addMessage('{0} uses {1} to lower {2}\'s draw hand by 2 ranks. Current rank is {3}', context.player, this, chosenPlayer, chosenPlayer.getTotalRank());
                }
            }
        });
    }
}
export = CheatinVarmint;
