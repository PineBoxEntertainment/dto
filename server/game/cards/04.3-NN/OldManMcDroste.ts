import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
class OldManMcDroste extends DudeCard {
    static code = '08009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => this.isAtDeed('out-town'),
            match: this,
            effect: ability.effects.modifyControl(1)
        });
        this.persistentEffect({
            targetController: 'any',
            condition: () => this.isAtDeed(),
            match: card => card.equals(this.locationCard),
            effect: ability.effects.modifyProduction(-3)
        });
        this.action({
            title: 'Old Man McDroste',
            playType: 'noon',
            condition: () => this.isAtDeed(),
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude to de-influence',
                cardCondition: {
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.untilEndOfPhase(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setInfluence(0)
                }), PhaseNames.Upkeep);
            }
        });
    }
}
export = OldManMcDroste;
