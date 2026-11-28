import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class OnwardChristianSoldiers extends SpellCard {
    static code = '14028';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Onward Christian Soldiers',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            difficulty: 4,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                const posse = requireShootout(this.game).getPosseByPlayer(context.player);
                if (posse) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: posse.getDudes(),
                        effect: [
                            ability.effects.modifyBullets(1),
                            ability.effects.cannotDecreaseBullets('opponent', context => resolvedAbility && resolvedAbility.isCardAbility()),
                            ability.effects.cannotBeSetToDraw('opponent', context => resolvedAbility && resolvedAbility.isCardAbility())
                        ]
                    }));
                }
            },
        });
    }
}
export = OnwardChristianSoldiers;
