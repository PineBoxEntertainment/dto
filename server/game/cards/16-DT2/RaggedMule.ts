import { requireDude, requireBoardCard } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class RaggedMule extends GoodsCard {
    static code = '24166';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Move Dude',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.choose({
                    'Pay 1 Ghost Rock': ability.costs.payGhostRock(1),
                    'Discard Ragged Mule': ability.costs.discardSelf()
                })
            ],
            target: { cardType: 'location' },
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            message: context => {
                const chosenTarget = requireBoardCard(context.target);
                return this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, this.getDudeToMove(context), chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireBoardCard(context.target);
                let dudeToMove = this.getDudeToMove(context);
                if (dudeToMove) {
                    this.game.resolveGameAction(GameActions.moveDude({
                        card: dudeToMove,
                        targetUuid: chosenTarget.uuid
                    }), context);
                }
            }
        });
        this.action({
            title: 'Shootout: Join Dude to posse',
            playType: ['shootout:join'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.choose({
                    'Pay 1 Ghost Rock': ability.costs.payGhostRock(1),
                    'Discard Ragged Mule': ability.costs.discardSelf()
                })
            ],
            actionContext: { card: this.parent, gameAction: 'joinPosse' },
            message: context => this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, this.getDudeToMove(context)),
            handler: context => {
                let dudeToMove = this.getDudeToMove(context);
                if (dudeToMove) {
                    this.game.resolveGameAction(GameActions.joinPosse({ card: dudeToMove }), context);
                }
            }
        });
    }
    getDudeToMove(context: ScriptContext) {
        let dudeToMove = this.parent;
        if (!dudeToMove && context.costs && context.costs.savedCardsInfo) {
            const savedParents = context.costs.savedCardsInfo.filter(cardInfo => cardInfo.parent).map(cardInfo => cardInfo.parent);
            if (savedParents.length) {
                dudeToMove = savedParents[0];
            }
        }
        return dudeToMove && requireDude(dudeToMove);
    }
}
export = RaggedMule;
