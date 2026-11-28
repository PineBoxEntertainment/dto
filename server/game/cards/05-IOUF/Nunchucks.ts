import { requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class Nunchucks extends GoodsCard {
    static code = '09029';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction({ keyword: 'kung fu' });
        this.whileAttached({
            condition: () => this.isParticipating(),
            effect: ability.effects.modifySkillRating('kung fu', 1)
        });
        this.reaction<CardScriptEvent<'onCardPulled'>>({
            title: 'React: Nunchucks',
            triggerBefore: true,
            when: {
                onCardPulled: () => true
            },
            // The legacy reaction-level condition was ignored by the engine.
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to reduce {2}\'s pull by {3}', context.player, this, context.event.props.pullingDude, Number(requireDude(this.parent).getSkillRating('kung fu'))),
            handler: context => {
                const saveEventHandler = context.event.handler;
                context.replaceHandler(event => {
                    if (event.value) {
                        event.value -= Number(requireDude(this.parent).getSkillRating('kung fu'));
                    }
                    else {
                        event.value = -1 * Number(requireDude(this.parent).getSkillRating('kung fu'));
                    }
                    saveEventHandler(event);
                });
            }
        });
    }
}
export = Nunchucks;
