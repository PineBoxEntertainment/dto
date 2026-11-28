import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class Enapay extends DudeCard {
    static code = '10008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.currentPhase === PhaseNames.HighNoon ||
                this.game.currentPhase === PhaseNames.Shootout,
            match: this,
            effect: ability.effects.modifyInfluence(2)
        });
        this.action({
            title: 'Raise a dude\'s influence',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                waitingPromptTitle: 'Waiting for opponent to choose a dude',
                cardCondition: {
                    location: 'play area',
                    condition: card => isDudeCard(card) && (!card.equals(this) &&
                        card.gamelocation === this.gamelocation)
                },
                cardType: 'dude'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} boots {1} to give {2} +1 influence', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyInfluence(1)
                }));
            }
        });
    }
}
export = Enapay;
