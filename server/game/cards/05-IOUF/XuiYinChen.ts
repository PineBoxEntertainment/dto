import { requireContext } from '../../types/cardScripts.js';
import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class XuiYinChen extends DudeCard {
    static code = '09009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Raise posse influence and make them studs',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1}\'s ability on their posse to give them +1 influence and make them studs', context.player, this),
            handler: (context) => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireContext(requireShootout(this.game).getPosseByPlayer(context.player)).getDudes(),
                    effect: [
                        ability.effects.modifyInfluence(1),
                        ability.effects.setAsStud()
                    ]
                }));
            }
        });
    }
}
export = XuiYinChen;
