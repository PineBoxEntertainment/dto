import type {CardScriptEvent} from '../../types/gameEvents.js';
import {requireAbility} from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');

class DiegoLinares extends DudeCard {
    static code = '18017';
    setupCardAbilities() {
        this.traitReaction<CardScriptEvent<'onGadgetInventing'>>({
            triggerBefore: true,
            when: {
                onGadgetInventing: event => event.scientist === this &&
                    event.gadget.hasOneOfKeywords(['horse', 'sidekick'])
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);

                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onGadgetInventing: event => event.gadget === context.event.gadget
                    },
                    match: this,
                    effect: ability.effects.modifySkillRating('mad scientist', 4)
                }));
            }
        });
    }
}

export = DiegoLinares;
