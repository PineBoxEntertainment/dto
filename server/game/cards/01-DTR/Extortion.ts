import { requireCard } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class Extortion extends ActionCard {
    static code = '01132';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Extortion',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a deed',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card.owner !== this.controller
                },
                cardType: ['deed']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to gain {2} GR', context.player, this, chosenTarget.production);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                context.player.modifyGhostRock(Number(chosenTarget.production));
            }
        });
    }
}
export = Extortion;
