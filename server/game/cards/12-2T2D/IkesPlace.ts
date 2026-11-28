import { requireCard, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DeedCard = require('../../deedcard.js');
class IkesPlace extends DeedCard {
    static code = '20034';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Ike\'s Place',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a deed',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card.controller === this.controller || (card instanceof DrawCard && this.isSameStreet(card))
                },
                cardType: ['deed']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to reduce {2}\'s CP and production to 0 until after Upkeep', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.untilEndOfPhase(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.setProduction(0),
                        ability.effects.setControl(0)
                    ]
                }), PhaseNames.Upkeep);
            }
        });
    }
}
export = IkesPlace;
