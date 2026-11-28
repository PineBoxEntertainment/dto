import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AndroclesBrocklehurst extends DudeCard {
    static code = '01050';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'AndroclesBrocklehurst',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose dude',
                cardCondition: { location: 'play area', controller: 'opponent', condition: card => isDudeCard(card) && (card.locationCard.owner === this.controller && card.locationCard.controller !== this.controller)
                },
                cardType: ['dude'],
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to represent {2} and gains {3} GR.', context.player, this, chosenTarget, chosenTarget.influence);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.controller.modifyGhostRock(Number(chosenTarget.influence));
            }
        });
    }
}
export = AndroclesBrocklehurst;
