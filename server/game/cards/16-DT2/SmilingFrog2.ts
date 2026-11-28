import { requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class SmilingFrog extends DudeCard {
    static code = '24062';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon/Shootout: Smiling Frog',
            playType: ['noon', 'shootout'],
            cost: ability.costs.discardFromHand(),
            message: context => this.game.addMessage('{0} uses {1} and discards {2} to give himself +{3} bullets', context.player, this, context.costs.discardFromHand, requireCard(context.costs.discardFromHand).suit.toLowerCase() === 'hearts' ? 2 : 1),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.modifyBullets(requireCard(context.costs.discardFromHand).suit.toLowerCase() === 'hearts' ? 2 : 1)
                }));
            }
        });
    }
}
export = SmilingFrog;
