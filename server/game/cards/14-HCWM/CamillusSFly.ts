import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class CamillusSFly extends DudeCard {
    static code = '22028';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Camillus S. Fly',
            when: {
                onCardEntersPlay: event => event.card === this && this.game.currentPhase === PhaseNames.HighNoon
            },
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card !== this)
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to make {2} a stud', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsStud()
                }));
            }
        });
    }
}
export = CamillusSFly;
