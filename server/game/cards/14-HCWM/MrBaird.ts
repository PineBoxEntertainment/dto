import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MrBaird extends DudeCard {
    static code = '22008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Mr. Baird',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1),
                ability.costs.discardFromHand(card => card.getType() === 'deed')
            ],
            target: {
                activePromptTitle: 'Choose a deed to put to hand',
                cardCondition: {
                    location: 'discard pile',
                    controller: 'current',
                    condition: card => !card.isOutOfTown()
                },
                cardType: ['deed']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} and discards {2} to put {3} into their hand', context.player, this, context.costs.discardFromHand, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                context.player.moveCardWithContext(chosenTarget, 'hand', context, true);
            }
        });
    }
}
export = MrBaird;
