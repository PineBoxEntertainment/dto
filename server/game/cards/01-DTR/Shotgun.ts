import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
import DudeCard = require('../../dudecard.js');

class Shotgun extends GoodsCard {
    static code = '01084';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shotgun',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                cardCondition: { location: 'play area', controller: 'opponent', participating: true,
                    condition: card => card instanceof DudeCard && this.parent instanceof DudeCard &&
                        Number(card.value) <= Number(this.parent.bullets)
                },
                cardType: 'dude',
                gameAction: 'ace'
            },
            message: context =>
                this.game.addMessage('{0} plays {1} to ace {2}', this.controller, this, context.target),
            handler: context => {
                if(!(context.target instanceof DudeCard)) {
                    return;
                }
                this.game.resolveGameAction(GameActions.aceCard({ card: context.target }), context);
            }
        });
    }
}

export = Shotgun;
