import { requireCard, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class JiaMein2 extends DudeCard {
    static code = '24050';
    setupCardAbilities() {
        this.action({
            title: 'Jia Mein',
            playType: ['shootout'],
            repeatable: true,
            target: {
                activePromptTitle: 'Select hex to attach to ' + this.title,
                cardCondition: { location: 'hand', condition: card => card.isHex() },
                cardType: ['spell']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                    playType: 'ability',
                    abilitySourceType: 'card',
                    targetParent: this
                }, () => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: this,
                        effect: ability.effects.setAsStud()
                    }));
                    this.game.addMessage('{0} uses {1} to learn {2} and make him a stud', context.player, this, chosenTarget);
                }), context.player, chosenTarget);
            }
        });
    }
}
export = JiaMein2;
