import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class FlameThrower extends GoodsCard {
    static code = '01091';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { providesStudBonus: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Flame-Thrower',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payXGhostRock(() => 1, () => 3)
            ],
            actionContext: { card: this, gameAction: 'increaseBullets' },
            message: context => this.game.addMessage('{0} uses {1} to boost its bullets by {2}', context.player, this, context.grCost),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: [
                        ability.effects.modifyBullets(Number(context.grCost))
                    ]
                }));
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireShootout(this.game),
                    effect: [
                        ability.effects.modifyLoserCasualties(1)
                    ]
                }));
            }
        });
    }
}
export = FlameThrower;
