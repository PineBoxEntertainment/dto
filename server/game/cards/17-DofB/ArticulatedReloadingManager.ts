import { requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions');
import GoodsCard = require('../../goodscard.js');
class ArticulatedReloadingManager extends GoodsCard {
    static code = '25040';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction(card => card.controller.equals(this.controller) &&
            isDudeCard(card) &&
            !card.hasAttachment(att => !att.equals(this) && att.code === '25040'));
        this.action({
            title: 'Unboot a card',
            playType: ['noon', 'shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose goods to unboot',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && card.parent && card.parent.equals(this.parent)
                },
                cardType: ['goods']
            },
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
export = ArticulatedReloadingManager;
