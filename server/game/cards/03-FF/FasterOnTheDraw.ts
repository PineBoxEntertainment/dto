import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class FasterOnTheDraw extends ActionCard {
    static code = '05037';
    setupCardAbilities() {
        this.action({
            title: 'Faster on the Draw',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Select your dude who will be faster on the draw',
                cardCondition: { location: 'play area', controller: 'current', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(1)
                }));
                let deputyBonus = '';
                if (chosenTarget.hasKeyword('deputy')) {
                    deputyBonus = ', makes them a stud';
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.setAsStud()
                    }));
                }
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select an opposing dude who is slower on the draw',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.isParticipating() && card.controller !== context.player),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: selectedCard,
                            effect: ability.effects.modifyBullets(-2)
                        }));
                        this.game.addMessage('{0} uses {1} to give {2} +1 bullets {3} and to give {4} -2 bullets', context.player, this, chosenTarget, deputyBonus, selectedCard);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = FasterOnTheDraw;
