import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class HattieDeLorre2 extends DudeCard {
    static code = '24076';
    setupCardAbilities() {
        this.action({
            title: 'Hattie DeLorre',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Select a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true, wanted: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to reduce {2}\'s bullets by 3', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(-3)
                    ]
                }));
            }
        });
    }
}
export = HattieDeLorre2;
