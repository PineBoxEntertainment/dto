import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ElGrajo extends DudeCard {
    static code = '07008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: El Grajo',
            playType: ['shootout'],
            cost: ability.costs.boot({
                type: 'goods',
                condition: card => card.parent === this && card.hasAllOfKeywords(['melee', 'weapon'])
            }),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const elBonus = Math.max(Number(this.bullets) + 2 > 4 ? 4 - Number(this.bullets) : 2, 0);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: [
                        ability.effects.modifyBullets(elBonus),
                        ability.effects.setAsStud()
                    ]
                }));
                this.game.addMessage('{0} uses {1}, booting his {2} to give him +{3} bullets and make him a stud', context.player, this, context.costs.boot, elBonus);
            }
        });
    }
}
export = ElGrajo;
