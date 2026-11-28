import { requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class IkeClanton extends DudeCard {
    static code = '20026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Ike Clanton',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select deed to become Rowdy',
                cardCondition: { location: 'play area', controller: 'any' },
                cardType: ['deed']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to give Rowdy keyword to {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.untilEndOfPhase(resolvedAbility, ability => ({
                    condition: () => true,
                    match: chosenTarget,
                    effect: ability.effects.addKeyword('rowdy')
                }), PhaseNames.Production);
            }
        });
    }
}
export = IkeClanton;
