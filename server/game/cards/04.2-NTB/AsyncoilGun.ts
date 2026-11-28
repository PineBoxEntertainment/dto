import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requirePull } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
class AsyncoilGun extends GoodsCard {
    static code = '07013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Asyncoil Gun',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.pull()
            ],
            target: {
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: card => isDudeCard(card) && (Number(card.value) <= Number(requireDude(this.parent).bullets))
                },
                cardType: 'dude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                if (requirePull(context).pulledSuit.toLowerCase() === 'clubs') {
                    const saveParent = this.parent;
                    this.game.resolveGameAction(GameActions.discardCard({ card: requireDude(this.parent) }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} but it blows up and discards {2}', context.player, this, saveParent);
                    });
                }
                else {
                    this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
                    });
                }
            }
        });
    }
}
export = AsyncoilGun;
