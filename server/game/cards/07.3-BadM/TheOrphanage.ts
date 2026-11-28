import DrawCard = require('../../drawcard.js');
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DeedCard = require('../../deedcard.js');
class TheOrphanage extends DeedCard {
    static code = '13011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'The Orphanage',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to give -1 CP and +2 production to all deeds with 2 or more CP', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.untilEndOfPhase(resolvedAbility, ability => ({
                    targetController: 'any',
                    condition: () => true,
                    match: card => card instanceof DrawCard && card.getType() === 'deed' && this.getDeedControlWoOrphanage(card) >= 2,
                    effect: [
                        ability.effects.modifyProduction(2),
                        ability.effects.modifyControl(-1)
                    ]
                }), PhaseNames.Upkeep);
            }
        });
    }
    getDeedControlWoOrphanage(card: DrawCard) {
        const effects = this.game.effectEngine.getAppliedEffectsOnTarget(card);
        if (effects && effects.some(effect => this.equals(effect.source))) {
            return card.control + 1;
        }
        return card.control;
    }
}
export = TheOrphanage;
