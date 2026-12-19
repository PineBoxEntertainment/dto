import { requireAbility } from '../../types/cardScripts.js';
import GoodsCard = require('../../goodscard.js');
class KineticAccretionActualizer extends GoodsCard {
    static code = '23040';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Kinetic Accretion Actualizer',
            playType: ['shootout'],
            repeatable: true,
            limit: 1,
            isLimitForRound: true,
            message: context => this.game.addMessage('{0} uses {1} to increase its bullet bonus by 1', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.untilEndOfRound(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.modifyBullets(1)
                }));
            }
        });
    }
}
export = KineticAccretionActualizer;
