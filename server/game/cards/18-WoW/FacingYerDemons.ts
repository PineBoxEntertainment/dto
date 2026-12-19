import { requireAbility, requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class FacingYerDemons extends ActionCard {
    static code = '26057';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Facing Yer Demons',
            playType: 'noon',
            target: {
                activePromptTitle: 'Choose your dude with no attached cards',
                cardType: 'dude',
                cardCondition: { location: 'play area', controller: 'current', condition: card => requireDude(card).attachments.length === 0 }
            },
            handler: context => this.applyAbilityEffect(requireAbility(context), ability => ({
                match: requireDude(context.target),
                effect: [ability.effects.modifyBullets(2), ability.effects.additionalCalloutRefusalDiscardCost(1)]
            })),
            message: context => this.game.addMessage('{0} uses {1} to give {2} +2 bullets and require a discard to refuse their callouts this turn', context.player, this, context.target)
        });
    }
}
export = FacingYerDemons;
