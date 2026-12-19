import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class Mausoleum extends DeedCard {
    static code = '19021';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Mausoleum',
            cost: ability.costs.bootSelf(),
            when: {
                onCardAced: event => !event.card.hasOneOfKeywords(['token', 'abomination']) && isDudeCard(event.card) && event.originalLocation === 'play area'
            },
            message: context => this.game.addMessage('{0} uses {1} to have it gain a permanent CP', context.player, this),
            handler: () => {
                this.modifyControl(1);
            }
        });
    }
}
export = Mausoleum;
