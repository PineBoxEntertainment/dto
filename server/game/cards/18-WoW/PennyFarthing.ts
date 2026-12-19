import { requireDude, requireBoardCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class PennyFarthing extends GoodsCard {
    static code = '26041';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({ condition: () => this.gamelocation === 'townsquare', effect: ability.effects.modifyInfluence(1) });
        this.action({ title: 'Noon: Ride to an adjacent location', playType: 'noon', cost: [ability.costs.bootSelf(), ability.costs.discardFromHand()],
            target: { activePromptTitle: 'Choose an adjacent location', cardType: ['deed', 'outfit', 'townsquare'], cardCondition: card => card.isLocationCard() && this.isAdjacent(card.uuid) },
            handler: context => this.game.resolveGameAction(GameActions.moveDude({ card: requireDude(this.parent), targetUuid: requireBoardCard(context.target).uuid }), context)
        });
    }
}
export = PennyFarthing;
