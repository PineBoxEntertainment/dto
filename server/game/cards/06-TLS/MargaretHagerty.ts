import type { CardScriptEvent } from '../../types/gameEvents.js';
import { requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MargaretHagerty extends DudeCard {
    static code = '10018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction<CardScriptEvent<'onGadgetInventing'>>({
            triggerBefore: true,
            when: {
                onGadgetInventing: event => event.scientist === this &&
                    isDudeCard(event.gadget)
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onGadgetInventing: event => event.gadget === context.event.gadget
                    },
                    match: this,
                    effect: ability.effects.modifySkillRating('mad scientist', 3)
                }));
            }
        });
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => isDudeCard(card) &&
                card.hasKeyword('gadget') &&
                card.gamelocation === this.gamelocation,
            effect: ability.effects.modifyUpkeep(-1)
        });
    }
}
export = MargaretHagerty;
