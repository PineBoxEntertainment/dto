import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class NegentropicPylon extends GoodsCard {
    static code = '26042';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({ condition: () => this.getGameLocation()?.isOpponentsHome(this.controller), match: this, effect: ability.effects.modifyControl(1) });
        this.traitReaction({ when: { onAtStartOfSundown: () => true },
            handler: context => context.player.pull((pulled, _value, suit) => {
                context.player.handlePulledCard(pulled);
                if(suit === 'Clubs' && this.location === 'play area') {
                    this.game.resolveGameAction(GameActions.discardCard({ card: this }), context);
                }
            }, true)
        });
    }
}
export = NegentropicPylon;
