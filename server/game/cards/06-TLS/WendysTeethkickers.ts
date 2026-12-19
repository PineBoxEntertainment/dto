import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class WendysTeethkickers extends GoodsCard {
    static code = '10026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Wendy\'s Teethkickers',
            when: {
                onDudeSentHome: event => event.options.originalLocation === this.gamelocation &&
                    event.card.booted &&
                    event.card.controller !== this.controller,
                onDudeMoved: event => event.options.originalLocation === this.gamelocation &&
                    event.target === event.card.controller.getOutfitCard().uuid &&
                    event.card.booted &&
                    event.card.controller !== this.controller
            },
            cost: ability.costs.bootSelf(),
            // The legacy reaction actionContext property was not consumed.
            message: context => this.game.addMessage('{0} uses {1} to give {2} +1 influence and unboot them', context.player, this, this.parent),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.untilEndOfRound(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: ability.effects.modifyInfluence(1)
                }));
                this.game.resolveGameAction(GameActions.unbootCard({ card: requireDude(this.parent) }), context);
            }
        });
    }
}
export = WendysTeethkickers;
