import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AgentMoquin extends DudeCard {
    static code = '25028';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onAbilityResolutionStarted'>>({
            title: 'React: Cancel action',
            triggerBefore: true,
            when: {
                onAbilityResolutionStarted: event => this.isParticipating() && this.controller !== event.context.player &&
                    ['shootout', 'shootout:join'].some(type => type === event.ability.playTypePlayed()) &&
                    event.ability.card?.getType() === 'action' &&
                    (!event.ability.card.getPrintedStat('cost') || event.ability.card.getPrintedStat('cost') === 0)
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to cancel {2}\'s ability', context.player, this, context.event.ability.card),
            handler: context => {
                this.lastingEffect(context.event.ability, ability => ({
                    until: {
                        onCardAbilityResolved: event => event.ability === context.event.ability
                    },
                    match: this,
                    effect: ability.effects.setActionPlacementLocation('discard pile')
                }));
                context.event.ability.cancel?.(true);
            }
        });
    }
}
export = AgentMoquin;
