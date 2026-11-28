import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class KentuckyWindage extends SpellCard {
    static code = '25043';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Make dude a stud',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: [
                        ability.effects.setAsStud()
                    ]
                }));
                this.game.addMessage('{0} uses {1} to make {2} a stud', context.player, this, this.parent);
            },
        });
        this.spellAction({
            title: 'Give dude +1 bullets',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: [
                        ability.effects.modifyBullets(1)
                    ]
                }));
                this.game.addMessage('{0} uses {1} to give {2} +1 bullets', context.player, this, this.parent);
            },
        });
    }
}
export = KentuckyWindage;
