import { requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
class TelepathyHelmet extends GoodsCard {
    static code = '02013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.controller.firstPlayer,
            effect: ability.effects.cannotBeAffectedByShootout('opponent')
        });
        this.action({
            title: 'Telepathy Helmet',
            playType: 'noon',
            cost: ability.costs.payGhostRock(1),
            repeatable: true,
            handler: context => {
                const scannee = context.player.getOpponent();
                if (scannee.hand.length) {
                    this.game.resolveGameAction(GameActions.lookAtHand({
                        player: context.player,
                        opponent: requireOpponent(context.player),
                        title: `Look at ${scannee.name}'s hand`,
                        numToShow: scannee.hand.length,
                        context
                    }), context);
                    this.game.addMessage('{0} uses {1} to look at {2}\'s play hand', context.player, this, scannee);
                }
                else {
                    this.game.addMessage('{0} uses {1}, but {2} has no cards in hand', context.player, this, scannee);
                }
            }
        });
    }
}
export = TelepathyHelmet;
