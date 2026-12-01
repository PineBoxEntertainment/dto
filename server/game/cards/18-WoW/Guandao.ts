import { requireAbility, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');

class Guandao extends GoodsCard {
    static code = '26038';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.location === 'play area' && this.parent && this.parent?.hasKeyword('kung fu'),
            effect: ability.effects.setAsStud()
        });
        this.action({
            title: 'Guandao',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to give {2} +1 bullet.', context.player, this, this.parent),
            handler: context => {
                this.applyAbilityEffect(requireAbility(context), ability => ({
                    match: requireDude(this.parent),
                    effect: ability.effects.modifyBullets(1)
                }));
            }
        });
    }
}

export = Guandao;
