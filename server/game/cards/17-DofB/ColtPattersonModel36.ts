import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class ColtPattersonModel36 extends GoodsCard {
    static code = '25041';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Add bullets and make a stud',
            playType: 'shootout',
            cost: [
                ability.costs.bootSelf()
            ],
            message: context => this.game.addMessage('{0} plays {1} to give {2} +2 bullets and make them a stud', context.player, this, this.parent),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.modifyBullets(2)
                    ]
                }));
            }
        });
    }
}
export = ColtPattersonModel36;
