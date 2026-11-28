import {requireCard} from '../../types/cardScripts.js';
import {requireAbility} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');

class JimmyTheSaint extends DudeCard {
    static code = '18019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onPhaseStarted: event => event.phase === PhaseNames.Upkeep &&
                    this.isAtDeed() && 
                    this.controller.equals(this.locationCard.controller)
            },
            handler: context => {
const resolvedAbility = requireAbility(context);

                this.untilEndOfPhase(resolvedAbility, ability => ({
                    match: requireCard(this.locationCard),
                    effect: ability.effects.productionToBeReceivedBy(context.player)
                }), PhaseNames.Upkeep);             
            }
        });

        this.persistentEffect({
            condition: () => this.isAtDeed() && 
                this.controller.equals(this.locationCard.controller) &&
                this.locationCard.hasKeyword('Casino'),
            match: card => card.equals(this.locationCard),
            effect: ability.effects.modifyProduction(1)
        });
    }
}


export = JimmyTheSaint;
