import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class TheFacelessOne extends DudeCard {
    static code = '21019';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: The Faceless One',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const bulletBonus = Number(chosenTarget.bullets) > 4 ? 4 : Number(chosenTarget.bullets);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.modifyBullets(bulletBonus)
                }));
                this.game.addMessage('{0} uses {1} to increase its bullets by {2}\'s bullet rating ({3})', context.player, this, chosenTarget, bulletBonus);
                if (Number(chosenTarget.getGrit(context)) >= 11) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.setMaxBullets(4)
                    }));
                    this.game.addMessage('{0} uses {1} to set maximum bullet rating of {2} to 4', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = TheFacelessOne;
