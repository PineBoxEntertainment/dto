import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class Cloak extends SpellCard {
    static code = '25046';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellReaction<CardScriptEvent<'onDudeSentHome'>>({
            triggerBefore: true,
            when: {
                onDudeSentHome: event => this.parent && this.parent.equals(event.card) &&
                    event.options.reason === 'callout_reject'
            },
            cost: [ability.costs.bootSelf()],
            difficulty: 5,
            onSuccess: (context) => {
                context.event.cancel();
                this.game.addMessage('{0} uses {1} to make {2} invisible so they stay put after refusing a callout', context.player, this, context.event.card);
            }
            // Legacy reaction-level source metadata was ignored.
        });
    }
}
export = Cloak;
