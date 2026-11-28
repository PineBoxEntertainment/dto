import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class MarkOfWar extends SpellCard {
    static code = '23042';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Mark of War',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: ability.effects.calloutCannotBeRefused()
                }));
                this.game.resolveGameAction(GameActions.discardCard({ card: this }), context);
                this.game.addMessage('{0} uses {1} to prevent other dudes from refusing {2}\'s call outs', context.player, this, this.parent);
            },
        });
    }
}
export = MarkOfWar;
