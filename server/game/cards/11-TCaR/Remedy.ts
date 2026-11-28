import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class Remedy extends SpellCard {
    static code = '19037';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Remedy',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'any', participating: true },
                cardType: ['dude']
            },
            difficulty: 7,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                chosenTarget.removeEffects(effect => (effect.gameAction === 'increaseBullets' ||
                    effect.gameAction === 'decreaseBullets' ||
                    effect.gameAction === 'setAsStud' ||
                    effect.gameAction === 'setAsDraw') &&
                    effect.source instanceof DrawCard && effect.source.getType() !== 'goods' &&
                    !effect.source.hasKeyword('weapon') &&
                    effect.source.parent !== chosenTarget);
                chosenTarget.removeStudEffect('chatcommand');
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPhaseFinished: () => true
                    },
                    condition: () => chosenTarget.isParticipating(),
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(-this.permanentBullets),
                        ability.effects.cannotLeaveShootout('any', context => context.ability && context.ability.isCardAbility())
                    ]
                }));
                this.game.addMessage('{0} uses {1} to remove all bullet modifiers except attached weapons from {2}', context.player, this, chosenTarget);
            },
        });
    }
}
export = Remedy;
