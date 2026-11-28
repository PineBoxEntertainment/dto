import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class WillaMaeMacGowanExp1 extends DudeCard {
    static code = '23027';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Willa Mae MacGowan (Exp.1)',
            playType: ['resolution'],
            cost: ability.costs.discardSelf(),
            target: {
                activePromptTitle: 'Choose dude to send home',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true,
                    condition: card => isDudeCard(card) && (card !== this)
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({
                    card: chosenTarget,
                    options: { needToBoot: false }
                }), context).thenExecute(() => {
                    if (chosenTarget.booted && context.player.getOpponent().isCheatin()) {
                        this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} and discards her to send {2} home and unboot them', context.player, this, chosenTarget);
                        });
                    }
                    else {
                        this.game.addMessage('{0} uses {1} and discards her to send {2} home', context.player, this, chosenTarget);
                    }
                });
            }
        });
    }
}
export = WillaMaeMacGowanExp1;
