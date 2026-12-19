import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class BatteredBanjo extends GoodsCard {
    static code = '22043';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Battered Banjo',
            triggerBefore: true,
            when: {
                onPullSuccess: event => event.source && event.source.hasKeyword('hymn') &&
                    event.source.gamelocation === this.gamelocation
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to give {2} +1 influence', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: ability.effects.modifyInfluence(1)
                }));
            }
        });
        this.action({
            title: 'Noon: Battered Banjo',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardSelf()
            ],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: 'decreaseBullets'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to give {2} -2 bullets', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(-2)
                }));
            }
        });
    }
}
export = BatteredBanjo;
