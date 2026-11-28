import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class StrengthOfTheAncestors extends SpellCard {
    static code = '10029';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Strength of the Ancestors',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: [
                        ability.effects.modifyBullets(3),
                        ability.effects.setAsStud(),
                        ability.effects.cannotBeBooted('opponent'),
                        ability.effects.cannotBeSentHome('opponent')
                    ]
                }));
                this.game.onceConditional('onDudeLeftLocation', { condition: event => event.card.equals(this.parent) }, () => this.game.effectEngine.unapplyAndRemove(effect => !!this.equals(effect.source)));
                this.game.addMessage('{0} uses {1} to give {2} +3 bullets, make them a stud and prevent them from being booted ' +
                    ' or sent home booted by opposing card effects while they do not leave {3}', context.player, this, this.parent, requireDude(this.parent).locationCard);
            },
        });
    }
}
export = StrengthOfTheAncestors;
