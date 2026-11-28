import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class PaleHorse extends GoodsCard {
    static code = '23039';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Cheatin\' Resolution: Pale Horse',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose dude to send home',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: card => isDudeCard(card) && (!card.hasHorse())
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot'],
                ifAble: true
            },
            handler: context => {
                const chosenTarget = context.target == null ? context.target : requireDude(context.target);
                if (chosenTarget) {
                    this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget);
                    });
                }
                else if (context.player.isCheatin()) {
                    this.game.addMessage('{0} uses {1} but it does not do anything', context.player, this);
                }
                if (!context.player.isCheatin()) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({
                        player: context.player,
                        amount: Number(requireDude(this.parent).bullets)
                    }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to reduce their casualties by {2}', context.player, this, requireDude(this.parent).bullets);
                    });
                }
            }
        });
    }
}
export = PaleHorse;
