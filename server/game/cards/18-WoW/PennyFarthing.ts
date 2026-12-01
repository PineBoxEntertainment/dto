import { requireBoardCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');

class PennyFarthing extends GoodsCard {
    static code = '26041';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.gamelocation === this.game.townsquare.uuid,
            effect: ability.effects.modifyInfluence(1)
        });
        this.action({
            title: 'Penny Farthing',
            playType: 'noon',
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand()
            ],
            handler: context => {
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Choose a location to move to.',
                    waitingPromptTitle: 'Waiting for opponent to move.',
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.isAdjacent(this.gamelocation)
                    },
                    cardType: ['location', 'townsquare'],
                    onSelect: (player, location) => {
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: requireDude(this.parent),
                            targetUuid: requireBoardCard(location).uuid
                        }), context);
                        this.game.addMessage('{0} uses {1}, discarding {2} to move {3} to {4}.',
                            player, this, context.costs.discardFromHand, this.parent, location);
                        return true;
                    }
                });
            }
        });
    }
}

export = PennyFarthing;
