import { requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class WillaMaeMacGowan extends DudeCard {
    static code = '13010';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Willa Mae MacGowan',
            playType: 'resolution',
            cost: ability.costs.aceSelf(),
            message: context => this.game.addMessage('{0} uses {1} to send all other dudes in her posse home booted', context.player, this),
            handler: context => {
                requireShootout(this.game).actOnPlayerPosse(context.player, card => requireShootout(this.game).sendHome(card, context));
            }
        });
    }
}
export = WillaMaeMacGowan;
