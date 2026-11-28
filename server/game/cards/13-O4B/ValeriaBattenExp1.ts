import { incomingPlayType, requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ValeriaBattenExp1 extends DudeCard {
    static code = '21037';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.canPerformSkillUsing('huckster', card => card.hasAllOfKeywords(['gadget', 'mystical']))
        });
        this.persistentEffect({
            condition: () => this.isParticipating(),
            match: this.game.getPlayers(),
            effect: [
                ability.effects.cannotModifyHandRanks(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context)))
            ]
        });
        this.action({
            title: 'Valeria Batten (Exp.1)',
            playType: ['noon'],
            cost: ability.costs.boot(card => card.location === 'play area' &&
                isDudeCard(card) &&
                card.controller === this.controller),
            message: context => this.game.addMessage('{0} uses {1} and boots {2} to give them +1 influence', context.player, this, requireDude(context.costs.boot)),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(context.costs.boot),
                    effect: ability.effects.modifyInfluence(1)
                }));
            }
        });
    }
}
export = ValeriaBattenExp1;
