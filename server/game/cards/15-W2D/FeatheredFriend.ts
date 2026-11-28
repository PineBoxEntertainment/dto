import { requireOpponent } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class FeatheredFriend extends GoodsCard {
    static code = '23037';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Feathered Friend',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.game.getDudesAtLocation(this.gamelocation, dude => dude.controller !== this.controller).length,
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but there is no opponent\'s dude at that location', context.player, this),
            handler: context => {
                this.handleFeatheredAbility(context);
            }
        });
        this.action({
            title: 'Shootout: Feathered Friend',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.handleFeatheredAbility(context);
            }
        });
    }
    handleFeatheredAbility(context: ScriptContext) {
        if (context.player.getOpponent().hand.length) {
            this.game.resolveGameAction(GameActions.lookAtHand({
                player: context.player,
                opponent: requireOpponent(context.player),
                title: `Look at ${context.player.getOpponent().name}'s card in hand`,
                numToShow: 1,
                context
            }), context);
            this.game.addMessage('{0} uses {1} to look at random card in {2}\'s hand', context.player, this, context.player.getOpponent());
        }
        else {
            this.game.addMessage('{0} uses {1}, but there is no card in {2}\'s hand to look at', context.player, this, context.player.getOpponent());
        }
    }
}
export = FeatheredFriend;
