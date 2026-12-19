import { requireDude, requireBoardCard } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import ActionCard = require('../../actioncard.js');
class OnTheLam extends ActionCard {
    static code = '26053';
    setupCardAbilities() {
        this.action({ title: 'Noon: Increase bounty and offer a move', playType: 'noon',
            target: { activePromptTitle: 'Choose a dude', cardType: 'dude', gameAction: 'addBounty', cardCondition: { location: 'play area' } },
            handler: context => {
                const dude = requireDude(context.target);
                this.game.resolveGameAction(GameActions.addBounty({ card: dude }), context).thenExecute(() => {
                    this.game.promptForYesNo(dude.controller, { title: 'Move this dude to another location?',
                        onYes: player => this.game.promptForLocation(player, { activePromptTitle: 'Choose another location',
                            cardCondition: card => card.uuid !== dude.gamelocation,
                            onSelect: (_player, location) => {
                                this.game.resolveGameAction(GameActions.moveDude({ card: dude, targetUuid: requireBoardCard(location).uuid }), context); return true;
                            }, source: this
                        }), source: this
                    });
                });
            }
        });
    }
}
export = OnTheLam;
