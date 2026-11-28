import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class BloodCurse extends SpellCard {
    static code = '01103';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Blood Curse',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to be cursed',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation ||
                        card.isAdjacent(this.gamelocation))
                },
                cardType: ['dude']
            },
            difficulty: 9,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(-1),
                        ability.effects.modifyInfluence(-1)
                    ]
                }));
                this.game.addMessage('{0} cursed {1} using {2} who gets -1 influence and -1 bullets', context.player, chosenTarget, this);
            },
        });
        this.spellAction({
            title: 'Shootout: Blood Curse',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to be cursed',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true
                },
                cardType: ['dude'],
                gameAction: 'decreaseBullets'
            },
            difficulty: 9,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(-2)
                    ]
                }));
                this.game.addMessage('{0} cursed {1} using {2} who gets -2 bullets', context.player, chosenTarget, this);
            },
        });
    }
}
export = BloodCurse;
