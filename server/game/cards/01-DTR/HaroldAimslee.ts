import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class HaroldAimslee extends DudeCard {
    static code = '01032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Harold Aimslee',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand()
            ],
            target: {
                activePromptTitle: 'Select non-Weapon Gadget',
                cardCondition: { location: 'discard pile', condition: card => card.hasKeyword('Gadget') && !card.hasKeyword('Weapon') }
            },
            message: context => this.game.addMessage('{0} uses {1} to discard {2} and get {3} to hand from discard pile', context.player, this, context.costs.discardFromHand, context.target),
            handler: context => {
                const chosenTarget = requireCard(context.target);
                if (!context.player.moveCardWithContext(chosenTarget, 'hand', context)) {
                    this.game.addMessage('{0} cannot move {1} because some effect prevents them from doing so', context.player, chosenTarget);
                }
            }
        });
    }
}
export = HaroldAimslee;
