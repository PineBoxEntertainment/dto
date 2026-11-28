import { requireAbility } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class StonesColtDragoons extends GoodsCard {
    static code = '20042';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onDudeJoinedPosse'>>({
            when: {
                onDudeJoinedPosse: event => event.card.controller !== this.controller &&
                    event.options.isCardEffect
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to boot {2} who does not unboot at Nightfall', context.player, this, context.event.card),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: context.event.card }), context);
                this.untilEndOfRound(resolvedAbility, ability => ({
                    match: context.event.card,
                    effect: ability.effects.doesNotUnbootAtNightfall()
                }));
            }
        });
    }
}
export = StonesColtDragoons;
