import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class ElectrostaticPumpGun extends GoodsCard {
    static code = '20038';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Electrostatic Pump Gun',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    // The misspelled participting property was ignored by the legacy matcher.
                },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to give {2} -1 bullets', context.player, this),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(-1)
                }));
                context.player.pull((pulledCard, pulledValue, pulledSuit) => {
                    if ('clubs' !== pulledSuit.toLowerCase() && chosenTarget.bullets === 0) {
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: chosenTarget,
                            effect: ability.effects.setAsDraw()
                        }));
                        this.game.addMessage('{0} uses {1} to set {2} as draw', context.player, this);
                    }
                }, true, { context });
            }
        });
    }
}
export = ElectrostaticPumpGun;
