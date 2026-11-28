import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class TallulahLulaMorgan extends DudeCard {
    static code = '03005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Tallulah "Lula" Morgan',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1)
            ],
            target: {
                activePromptTitle: 'Choose a deed',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => !card.owner.equals(this.controller)
                },
                cardType: ['deed']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to gain {2} GR from {3}', context.player, this, chosenTarget.production, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                return context.player.modifyGhostRock(Number(chosenTarget.production));
            }
        });
    }
}
export = TallulahLulaMorgan;
