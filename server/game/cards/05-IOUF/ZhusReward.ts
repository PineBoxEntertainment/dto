import type DudeCard = require('../../dudecard.js');
import { requireContext, requireOpponent } from '../../types/cardScripts.js';
import { requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import TechniqueCard = require('../../techniquecard.js');
class ZhusReward extends TechniqueCard {
    static code = '09040';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.techniqueAction({
            title: 'Zhu\'s Reward',
            playType: ['shootout'],
            cost: ability.costs.bootKfDude(),
            onSuccess: (context) => {
                const opponent = requireOpponent(context.player);
                const opponentPosse = requireShootout(this.game).getPosseByPlayer(opponent);
                const expelledDudes: DudeCard[] = [];
                requireContext(opponentPosse).actOnPosse(dude => {
                    if (Number(dude.value) < Number(context.kfDude.bullets)) {
                        const event = this.game.resolveGameAction(GameActions.sendHome({ card: dude }), context);
                        if (!event.isNull()) {
                            expelledDudes.push(dude);
                        }
                    }
                });
                if (expelledDudes) {
                    this.game.addMessage('{0} uses {1} to send home booted dude(s) {2}', context.player, this, expelledDudes);
                }
                else {
                    this.game.addMessage('{0} uses {1} but does not send home booted any dudes', context.player, this);
                }
            },
        });
    }
}
export = ZhusReward;
