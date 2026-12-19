import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class TownCouncil extends DeedCard {
    static code = '02011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Town Council',
            when: {
                onLowballWinnerDetermined: event => event.winner === this.controller
            },
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to give {2} +3 influence until after next Noon play', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onAbilityResolutionFinished: event => event.ability &&
                            (event.ability.playTypePlayed() === 'noon' ||
                                event.ability.abilitySourceType === 'game'),
                        onPassAction: () => true
                    },
                    match: chosenTarget,
                    effect: ability.effects.modifyInfluence(3)
                }));
            }
        });
    }
}
export = TownCouncil;
