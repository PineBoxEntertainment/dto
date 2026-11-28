import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class Puppet extends SpellCard {
    static code = '04017';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Puppet',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude']
            },
            difficulty: context => {
                const chosenTarget = requireDude(context.target);
                return Number(chosenTarget.getGrit(context));
            },
            message: context => this.game.addMessage('{0} uses {1} to take control of {2}', context.player, this, context.target),
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.takeControl(context.player)
                }));
            },
        });
    }
}
export = Puppet;
