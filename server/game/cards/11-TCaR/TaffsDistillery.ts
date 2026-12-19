import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class TaffsDistillery extends DeedCard {
    static code = '19020';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Taff\'s Distillery',
            when: {
                onJobSuccessful: event => event.context?.player === this.controller &&
                    !['outfit', 'legend'].some(type => type === requireCard(event.context?.source).getType()) &&
                    event.job.mark !== this.controller.getOutfitCard()
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to draw a card', context.player, this),
            handler: context => {
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = TaffsDistillery;
