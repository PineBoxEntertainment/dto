import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class GeneNorthStar extends DudeCard {
    static code = '17003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Gene North Star',
            playType: ['shootout'],
            cost: ability.costs.discardFromPlay(card => this.equals(card.parent) &&
                card.hasKeyword('spirit')),
            message: context => this.game.addMessage('{0} uses {1}, discarding his {2} to give him +2 bullets', context.player, this, context.costs.discardFromPlay),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.modifyBullets(2)
                }));
            }
        });
    }
}
export = GeneNorthStar;
