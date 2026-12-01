import { requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class SightBeyondSight2 extends SpellCard {
    static code = '24190';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Look at 1 card',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: context => {
                this.game.resolveGameAction(GameActions.lookAtHand({
                    player: context.player,
                    opponent: requireOpponent(context.player),
                    title: `Look at ${requireOpponent(context.player).name}'s hand`,
                    numToShow: 1,
                    // Legacy hand inspection ignores message metadata.
                    context
                }), context);
            }
        });
        this.spellAction({
            title: 'Look at 2 cards',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            difficulty: 9,
            onSuccess: context => {
                this.game.resolveGameAction(GameActions.lookAtHand({
                    player: context.player,
                    opponent: requireOpponent(context.player),
                    title: `Look at ${requireOpponent(context.player).name}'s hand`,
                    numToShow: 2,
                    // Legacy hand inspection ignores message metadata.
                    context
                }), context);
            }
        });
        this.spellAction({
            title: 'Look at 3 cards',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            difficulty: 12,
            onSuccess: context => {
                this.game.resolveGameAction(GameActions.lookAtHand({
                    player: context.player,
                    opponent: requireOpponent(context.player),
                    title: `Look at ${requireOpponent(context.player).name}'s hand`,
                    numToShow: 3,
                    // Legacy hand inspection ignores message metadata.
                    context
                }), context);
            }
        });
    }
}
export = SightBeyondSight2;
