import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class TheMixer extends DudeCard {
    static code = '16003';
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
                return this.game.addMessage('{0} uses {1} to make {2} ignore all bullet modifiers', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.ignoreBulletModifiers('any', context => !context.source || context.source.getType() !== 'goods' || context.source.parent !== Reflect.get(context, 'card'))
                    ]
                }));
            }
        });
    }
}
export = TheMixer;
