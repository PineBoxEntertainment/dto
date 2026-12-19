import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class FelixCutler extends DudeCard {
    static code = '25022';
    setupCardAbilities() {
        this.action({
            title: 'Unboot Hex or Goods',
            playType: ['resolution'],
            target: {
                activePromptTitle: 'Select Hex or Goods',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true,
                    condition: card => card.getType() === 'goods' ||
                        card.isHex()
                },
                cardType: ['spell', 'goods']
            },
            ifCondition: context => context.player.isCheatin(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but fails because their hand is legal', context.player, this),
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to unboot {2} and reset its abilities', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
                chosenTarget.resetAbilities();
            }
        });
    }
}
export = FelixCutler;
