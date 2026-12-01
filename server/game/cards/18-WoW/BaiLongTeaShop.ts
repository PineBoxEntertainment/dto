import DudeCard = require('../../dudecard.js');
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');

class BaiLongTeaShop extends DeedCard {
    static code = '26031';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Bai Long Tea Shop',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an adjacent dude with zero influence to move here.',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card instanceof DudeCard && card.influence === 0 && this.isAdjacent(card.gamelocation)
                },
                cardType: 'dude'
            },
            message: context =>
                this.game.addMessage('{0} uses {1}, moving {2} to it.', context.player, this, context.target),
            handler: context => {
                this.game.resolveGameAction(GameActions.moveDude({ card: requireDude(context.target), targetUuid: this.gamelocation }), context);
            }
        });
    }
}

export = BaiLongTeaShop;
