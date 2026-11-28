import { requireOpponent } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');

class TheRoyalsHoyle extends GoodsCard {
    static code = '26043';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'The Royal\'s Hoyle',
            playType: 'cheatin resolution',
            cost: ability.costs.bootSelf(),
            handler: context => {
                requireOpponent(this.controller).discardFromHand(1, discarded => {
                    this.game.addMessage('{0} uses {1} to make {2} discard {3}.',
                        this.controller, this, requireOpponent(this.controller), discarded);
                    if(this.game.shootout) {
                        this.game.resolveGameAction(GameActions.decreaseCasualties({
                            player: this.controller,
                            amount: 1
                        }), context).thenExecute(() => {
                            this.game.addMessage('{0} also reduces {1}\'s casualties by 1.', this, this.controller);
                        });
                    }
                    if(this.parent?.hasKeyword('huckster')) {
                        this.controller.drawCardsToHand(1, context);
                        this.game.addMessage('{0} also lets {1} draw a card.', this, this.controller);
                    }
                });
            }
        });
    }
}

export = TheRoyalsHoyle;
