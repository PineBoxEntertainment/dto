import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class WinchesterModel1873 extends GoodsCard {
    static code = '06015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Winchester Model 1873',
            playType: 'shootout',
            cost: [
                ability.costs.bootSelf(),
                ability.costs.bootParent()
            ],
            message: context => this.game.addMessage('{0} plays {1} to give {2} +1 bullets and make them a stud', context.player, this, this.parent),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.modifyBullets(1)
                    ]
                }));
            }
        });
    }
}
export = WinchesterModel1873;
