import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class HolyWheelGun extends GoodsCard {
    static code = '03015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Holy Wheel Gun',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                let text = '{0} uses {1} to give {2} -1 bullets';
                if (chosenTarget.hasKeyword('abomination')) {
                    text += ' and they have to be selected as first casualty';
                }
                this.game.addMessage(text, context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(-1)
                }));
                if (chosenTarget.hasKeyword('abomination')) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.selectAsFirstCasualty(this)
                    }));
                }
            }
        });
    }
}
export = HolyWheelGun;
