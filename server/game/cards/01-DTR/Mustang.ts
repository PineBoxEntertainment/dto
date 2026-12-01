import { requireBoardCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class Mustang extends GoodsCard {
    static code = '01086';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Mustang',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: { cardType: 'location' },
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                const attachedDude = requireDude(this.parent);
                return this.game.addMessage('{0} uses {1} with its rider {2} to move to {3}', context.player, this, attachedDude, chosenTarget.title);
            },
            handler: context => {
                const chosenTarget = requireBoardCard(context.target);
                const attachedDude = requireDude(this.parent);
                this.game.resolveGameAction(GameActions.moveDude({ card: attachedDude, targetUuid: chosenTarget.uuid }), context);
            }
        });
    }
}
export = Mustang;
