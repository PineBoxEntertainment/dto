import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class CharleyBull extends DudeCard {
    static code = '25016';
    setupCardAbilities() {
        this.action({
            title: 'Reduce bullets',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose dude to reduce bullets',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to reduce {2}\'s bullets by {3}', context.player, this, chosenTarget, this.influence);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(Number(this.influence) * -1)
                    ]
                }));
            }
        });
    }
}
export = CharleyBull;
