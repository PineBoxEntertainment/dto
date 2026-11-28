import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class MountainLionsDen extends SpellCard {
    static code = '25047';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Give posse +1 bullets',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                const posse = requireShootout(this.game).getPosseByPlayer(context.player);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: posse?.getDudes() ?? [],
                    effect: [
                        ability.effects.modifyBullets(1),
                        ability.effects.cannotDecreaseBullets('opponent', context => context.ability && context.ability.isCardAbility()),
                        ability.effects.cannotBeSetToDraw('opponent', context => context.ability && context.ability.isCardAbility())
                    ]
                }));
                this.game.addMessage('{0} uses {1} to give each dude in their posse +1 bullets, and their bullets cannot be affected', context.player, this);
            },
        });
    }
}
export = MountainLionsDen;
