import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class Bluetick extends GoodsCard {
    static code = '01082';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Bluetick',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select wanted dude to chase',
                cardCondition: { location: 'play area', wanted: true },
                cardType: 'dude'
            },
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            message: context => {
                const chosenTarget = requireDude(context.target);
                const attachedDude = requireDude(this.parent);
                return this.game.addMessage('{0} uses {1} with its master {2} to chase {3} in {4}', context.player, this, attachedDude, chosenTarget, chosenTarget.locationCard);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const attachedDude = requireDude(this.parent);
                this.game.resolveGameAction(GameActions.moveDude({ card: attachedDude, targetUuid: chosenTarget.gamelocation, options: { removeAll: true } }), context);
            }
        });
    }
}
export = Bluetick;
