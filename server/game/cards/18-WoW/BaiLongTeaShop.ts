import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DeedCard = require('../../deedcard.js');
class BaiLongTeaShop extends DeedCard {
    static code = '26031';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({ title: 'Noon: Move a zero influence dude here', playType: 'noon', cost: ability.costs.bootSelf(),
            target: { activePromptTitle: 'Choose an adjacent dude with zero influence', cardType: 'dude', gameAction: 'moveDude', cardCondition: { location: 'play area', condition: card => isDudeCard(card) && Number(card.influence) === 0 && card.isAdjacent(this.uuid) } },
            handler: context => this.game.resolveGameAction(GameActions.moveDude({ card: requireDude(context.target), targetUuid: this.uuid }), context)
        });
    }
}
export = BaiLongTeaShop;
