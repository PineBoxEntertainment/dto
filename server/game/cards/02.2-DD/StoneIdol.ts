import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class StoneIdol extends GoodsCard {
    static code = '03016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Stone Idol',
            playType: ['noon', 'shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to weaken',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (!this.game.shootout ||
                        (this.parent && this.parent.isParticipating() && card.isParticipating()))
                },
                cardType: 'dude'
            },
            message: context => this.game.addMessage('{0} uses {1} to lower {2}\'s value by 3', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyValue(-3)
                }));
            }
        });
    }
}
export = StoneIdol;
