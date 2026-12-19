import { incomingPlayType, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class CampbellHatchBilliardParlor extends DeedCard {
    static code = '20031';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Campbell & Hatch Billiard Parlor',
            when: {
                onPossesFormed: () => true
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to prevent hand rank modifications, and to prevent discaring and acing of dudes during first round', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this.game.getPlayers(),
                    effect: [
                        ability.effects.cannotModifyHandRanks(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context)))
                    ]
                }));
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true,
                        onShootoutPhaseFinished: () => true
                    },
                    condition: () => true,
                    match: card => isDudeCard(card) && card.isParticipating(),
                    effect: [
                        ability.effects.cannotBeAced('any', context => this.abilityProtectCondition(context)),
                        ability.effects.cannotBeDiscarded('any', context => this.abilityProtectCondition(context))
                    ]
                }));
            }
        });
    }
    abilityProtectCondition(context: unknown) {
        return ['shootout', 'resolution'].some(type => type === incomingPlayType(context));
    }
}
export = CampbellHatchBilliardParlor;
