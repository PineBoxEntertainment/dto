import type {CardScriptEvent} from '../../types/gameEvents.js';
import {requireAbility} from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');

class StevieLyndon extends DudeCard {
    static code = '18009';
    setupCardAbilities() {
        this.traitReaction<CardScriptEvent<'onCardAbilityInitiated'>>({
            triggerBefore: true,
            when: {
                onCardAbilityInitiated: event => event.source && this.equals(event.source.parent) && event.source.hasKeyword('hymn')
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);

                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onCardAbilityResolved: event => event.ability === context.event.ability
                    },
                    match: this,
                    effect: ability.effects.modifySkillRating('blessed', 4)
                }));
            }
        });
    }
}

export = StevieLyndon;
