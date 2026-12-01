import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class AgentProvocateur extends DudeCard {
    static code = '19018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.cannotBeMoved(),
                ability.effects.cannotAttachCards()
            ]
        });
        this.reaction({
            title: 'Agent Provocateur',
            when: {
                onSundownAfterVictoryCheck: () => true
            },
            cost: ability.costs.aceSelf(),
            target: {
                activePromptTitle: 'Choose a dude to play',
                cardCondition: { location: 'hand', controller: 'current' },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to play {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(4), context.player, chosenTarget);
            }
        });
    }
}
export = AgentProvocateur;
