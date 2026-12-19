import { incomingPlayType, requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class CavalryEscort extends GoodsCard {
    static code = '19032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Cavalry Escort',
            when: {
                onShootoutCasualtiesStepStarted: () => true
            },
            cost: ability.costs.bootSelf(),
            // actionContext was ignored by reactions; preserve the existing gating.
            message: context => this.game.addMessage('{0} uses {1} to join {2} to posse booted. React abilities cannot increase casualties this round', context.player, this, this.parent),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.joinPosse({
                    card: requireDude(this.parent),
                    options: { needToBoot: true }
                }), context);
                this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                    match: this.game.getPlayers(),
                    effect: ability.effects.cannotIncreaseCasualties(this, context => incomingPlayType(context) === 'react')
                }));
            }
        });
    }
}
export = CavalryEscort;
