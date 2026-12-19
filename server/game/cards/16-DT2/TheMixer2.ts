import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard');
class TheMixer2 extends DudeCard {
    static code = '24056';
    setupCardAbilities() {
        this.action({
            title: 'The Mixer',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'any', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to make {2} ignore {3}\'s bullet modifiers except from attached goods', context.player, this, chosenTarget, context.player.getOpponent());
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.ignoreBulletModifiers('any', context => !context.player.equals(this.controller) &&
                            (context.source?.getType() === 'action' || (context.ability && context.ability.isCardAbility())))
                    ]
                }));
            }
        });
    }
}
export = TheMixer2;
