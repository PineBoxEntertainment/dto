import { requireOpponent } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class QuickdrawHandgun extends GoodsCard {
    static code = '01093';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Quickdraw Handgun',
            playType: 'cheatin resolution',
            condition: () => !this.controller.isCheatin(),
            cost: ability.costs.bootSelf(),
            message: context => {
                const attachedDude = requireDude(this.parent);
                return this.game.addMessage('{0} uses {1} to swap draw hands', context.player, this, attachedDude);
            },
            handler: context => {
                const opponent = requireOpponent(context.player);
                const savedThisInfo = { drawHand: [...context.player.drawHand], handResult: context.player.handResult };
                const savedOppInfo = { drawHand: [...opponent.drawHand], handResult: opponent.handResult };
                context.player.drawHand = savedOppInfo.drawHand;
                context.player.handResult = savedOppInfo.handResult;
                opponent.drawHand = savedThisInfo.drawHand;
                opponent.handResult = savedThisInfo.handResult;
                opponent.maxAllowedCheatin = 0;
                context.player.determineHandResult('changes hand to');
                opponent.determineHandResult('changes hand to');
                this.game.addMessage('{0}\'s current rank: {1} (modifier {2})', context.player, context.player.getTotalRank(), context.player.rankModifier);
                this.game.addMessage('{0}\'s current rank: {1} (modifier {2})', opponent, opponent.getTotalRank(), opponent.rankModifier);
            }
        });
    }
}
export = QuickdrawHandgun;
