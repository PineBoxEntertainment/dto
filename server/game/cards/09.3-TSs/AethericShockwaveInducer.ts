import { requireAbility } from '../../types/cardScripts.js';
import GoodsCard = require('../../goodscard.js');
class AethericShockwaveInducer extends GoodsCard {
    static code = '17014';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onShooterPicked: event => event.card === this.parent
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                context.player.pull((pulledCard, pulledValue, pulledSuit) => {
                    if (pulledSuit === 'Clubs') {
                        this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                            match: this,
                            effect: ability.effects.modifyBullets(-3)
                        }));
                        this.game.addMessage('{0} gives -3 bullets penalty to {1} because it fails', context.player, this);
                    }
                }, true, { context });
            }
        });
    }
}
export = AethericShockwaveInducer;
