import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions');
class NuttalMannsNo10Saloon extends DeedCard {
    static code = '23035';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Nuttal & Mann\'s No.10 Saloon',
            playType: ['noon', 'shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1)
            ],
            target: {
                activePromptTitle: 'Choose a dude to boot/unboot',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: card => requireDude(card).booted ? 'unboot' : 'boot'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                if (chosenTarget.booted) {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} and pays 1 GR to unboot {2}', context.player, this, chosenTarget);
                    });
                }
                else {
                    this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} and pays 1 GR to boot {2}', context.player, this, chosenTarget);
                    });
                }
            }
        });
    }
}
export = NuttalMannsNo10Saloon;
