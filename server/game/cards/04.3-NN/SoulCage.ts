import { requireOpponent } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class SoulCage extends GoodsCard {
    static code = '08016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Soul Cage',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose abomination',
                cardCondition: {
                    location: ['dead pile', 'discard pile'],
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.hasKeyword('abomination') &&
                        requireOpponent(this.controller).getTotalRank() >= Number(card.cost))
                },
                cardType: ['dude'],
                gameAction: 'putIntoPlay'
            },
            message: context => this.game.addMessage('{0} uses {1} to put {2} into play', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.putIntoPlay({
                    player: context.player,
                    card: chosenTarget,
                    params: {
                        targetLocationUuid: this.gamelocation,
                        context: context
                    }
                }), context).thenExecute(() => {
                    if (this.game.shootout) {
                        this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context);
                    }
                });
            }
        });
    }
}
export = SoulCage;
