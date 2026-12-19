import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class BiltonCollectionAgency extends DeedCard {
    static code = '19027';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Collect Extra Production',
            when: {
                onProductionReceived: () => true
            },
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a deed you control but do not own',
                waitingPromptTitle: 'Waiting for opponent to choose a deed',
                cardCondition: { location: 'play area', controller: 'current', condition: card => card.owner !== this.controller },
                cardType: ['deed']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.controller.modifyGhostRock(Number(chosenTarget.production));
                this.game.addMessage('{0} uses {1} to gain {2} GR from {3}', this.controller, this, chosenTarget.production, chosenTarget);
            }
        });
    }
}
export = BiltonCollectionAgency;
