import { isDudeCard } from '../../types/physicalCards.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DrawCard = require('../../drawcard.js');
import GoodsCard = require('../../goodscard.js');
class FaithfulHound extends GoodsCard {
    static code = '02014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Faithful Hound',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a goods',
                cardCondition: { location: 'play area', controller: 'opponent', condition: card => card instanceof DrawCard && !!card.parent && isDudeCard(card.parent) && card.parent.isParticipating() },
                cardType: ['goods'],
                gameAction: 'discard'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                context.player.handlePull({
                    successCondition: pulledValue => pulledValue < Number(chosenTarget.value),
                    successHandler: () => {
                        this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
                        this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
                    },
                    failHandler: () => {
                        this.game.addMessage('{0} uses {1} and tries to discard {2}, but fails', context.player, this, chosenTarget);
                    },
                    source: this
                }, context);
            }
        });
    }
}
export = FaithfulHound;
