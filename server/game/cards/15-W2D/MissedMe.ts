import { findOpponent, requireOpponent, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class MissedMe extends SpellCard {
    static code = '23041';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Cheatin\' Resolution: Missed Me!',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            onSuccess: (context) => {
                const opponent = findOpponent(context.player);
                const oppPosse = requireShootout(this.game).getPosseByPlayer(opponent);
                if (!oppPosse || !opponent) {
                    return;
                }
                const totalDudesAndSK = oppPosse.getDudes().reduce((total, dude) => total + dude.getAttachmentsByKeywords(['sidekick']).length + 1, 0);
                const rankMod = totalDudesAndSK > 4 ? -4 : -totalDudesAndSK;
                if (opponent.modifyRank(rankMod, context)) {
                    this.game.addMessage('{0} uses {1} to decrease {2}\'s rank by {3}; Current rank is {4}', context.player, this, opponent, rankMod, opponent.getTotalRank());
                }
            },
        });
    }
}
export = MissedMe;
