import { requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class DynamiteJacc extends DudeCard {
    static code = '23002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: "Dynamite" Jacc',
            playType: ['resolution'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.aceSelf()
            ],
            handler: context => {
                this.game.resolveGameAction(GameActions.increaseCasualties({
                    player: requireOpponent(context.player),
                    amount: 2
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} boots and aces {1} to increase {2}\'s casualties by 2', context.player, this, context.player.getOpponent());
                });
            }
        });
    }
}
export = DynamiteJacc;
