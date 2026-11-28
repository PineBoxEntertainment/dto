import { requireDude, requireContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class Shotgun2 extends GoodsCard {
    static code = '24151';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shotgun',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                cardCondition: { location: 'play area', controller: 'opponent', participating: true,
                    condition: card => isDudeCard(card) && (Number(card.value) < Number(requireDude(this.parent).bullets))
                },
                cardType: 'dude',
                gameAction: 'ace'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} to ace {2}', this.controller, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = Shotgun2;
