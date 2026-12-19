import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class ScoopHound extends GoodsCard {
    static code = '07014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Scoop Hound',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to prevent shootout plays to bring dudes into either posse or send dudes home booted', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                requireShootout(this.game).actOnAllParticipants(dude => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: dude,
                        effect: ability.effects.cannotBeSentHomeByShootout()
                    }));
                });
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireShootout(this.game),
                    effect: [
                        ability.effects.cannotBringDudesIntoPosseByShootout()
                    ]
                }));
            }
        });
    }
}
export = ScoopHound;
