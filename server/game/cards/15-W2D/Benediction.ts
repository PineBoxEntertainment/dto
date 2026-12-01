import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import SpellCard = require('../../spellcard.js');
class Benediction extends SpellCard {
    static code = '23044';
    setupCardAbilities() {
        this.spellAction({
            title: 'Noon: Benediction',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose another dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card !== this.parent &&
                        card.isNearby(this.gamelocation))
                },
                cardType: ['dude']
            },
            difficulty: 6,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                if(!chosenTarget.isSkilled()) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.modifyBullets(1)
                    }));
                    this.game.addMessage('{0} uses {1} to give {2} +1 bullets', context.player, this, chosenTarget);
                } else {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: chosenTarget.getSkills().map(skillname => ability.effects.modifySkillRating(skillname, 2))
                    }));
                    this.game.addMessage('{0} uses {1} to give {2} +2 to all of their skills', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = Benediction;
