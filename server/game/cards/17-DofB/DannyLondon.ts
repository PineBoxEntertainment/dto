import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class DannyLondon extends DudeCard {
    static code = '25012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            // Add always-on condition if effect is state dependent so it will be
            // rechecked after every event
            condition: () => true,
            match: card => card.location === 'play area' && isDudeCard(card) &&
                card.hasKeyword('abomination') && card.isNearby(this.gamelocation),
            effect: [
                ability.effects.doesNotGetBountyOnJoin(this)
            ]
        });
        this.action({
            title: 'Change bullets',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Select your abomination',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    keyword: 'abomination',
                    participating: true
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to set his bullet type and bullet count based on {2} ({3}, {4})', context.player, this, chosenTarget, chosenTarget.isStud() ? 'stud' : 'draw', chosenTarget.bullets);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: [
                        chosenTarget.isStud() ? ability.effects.setAsStud() : ability.effects.setAsDraw(),
                        ability.effects.modifyBullets(Number(chosenTarget.bullets) - Number(this.bullets))
                    ]
                }));
            }
        });
    }
}
export = DannyLondon;
