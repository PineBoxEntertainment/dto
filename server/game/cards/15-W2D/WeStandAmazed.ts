import { requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class WeStandAmazed extends SpellCard {
    static code = '23043';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellReaction<CardScriptEvent<'onCardDiscarded'>>({
            title: 'React: We Stand Amazed',
            triggerBefore: true,
            when: {
                onCardDiscarded: event => event.card.isParticipating() &&
                    isDudeCard(event.card) &&
                    event.isCasualty
            },
            cost: ability.costs.bootSelf(),
            difficulty: context => Number(requireDude(context.event.card).getGrit(context)),
            onSuccess: (context) => {
                const saveEventHandler = context.event.handler;
                context.replaceHandler(event => {
                    const sendHomeEvent = this.game.resolveGameAction(GameActions.sendHome({ card: requireDude(context.event.card) }), context);
                    if (!sendHomeEvent.isNull()) {
                        this.game.addMessage('{0} uses {1} to save {2} and send them home booted instead', context.player, this, context.event.card);
                    }
                    else {
                        this.game.addMessage('{0} uses {1}, but {2} could not be saved because some effect prevented them from being sent home booted instead', context.player, this, context.event.card);
                        saveEventHandler(event);
                    }
                });
            }
            // The reaction-level source property was ignored.
        });
    }
}
export = WeStandAmazed;
