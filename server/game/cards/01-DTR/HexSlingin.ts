import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class HexSlingin extends ActionCard {
    static code = '01136';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Hex Slingin\'',
            playType: ['resolution'],
            cost: ability.costs.discardFromPlay({
                type: 'spell',
                condition: card => card.isHex() && !!card.parent && card.parent.isParticipating()
            }),
            handler: context => {
                if (context.player.modifyRank(2, context)) {
                    this.game.addMessage('{0} uses {1} to raise their draw hand by 2 ranks. Current rank is {2}', context.player, this, context.player.getTotalRank());
                }
            }
        });
    }
}
export = HexSlingin;
