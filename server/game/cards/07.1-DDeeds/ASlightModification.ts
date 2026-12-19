import { requireContext } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class ASlightModification extends ActionCard {
    static code = '11022';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onAbilityResolutionStarted'>>({
            title: 'React: A Slight Modification',
            triggerBefore: true,
            when: {
                onAbilityResolutionStarted: event => event.context.player !== this.controller &&
                    ['shootout', 'shootout:join', 'resolution'].some(type => type === event.ability.playTypePlayed())
            },
            cost: ability.costs.boot(card => card.isParticipating() &&
                card.parent && isDudeCard(card.parent) &&
                card.hasKeyword('gadget')),
            message: context => this.game.addMessage('{0} uses {1} and boots {2} to prevent any effect of a {3}', context.player, this, context.costs.boot, context.event.ability.card),
            handler: context => {
                requireContext(context.event.ability.cancel).call(context.event.ability, true);
            }
        });
    }
}
export = ASlightModification;
