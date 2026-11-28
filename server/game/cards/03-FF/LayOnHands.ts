import type { CardScriptEvent } from '../../types/gameEvents.js';
import { requireAbility, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class LayOnHands extends SpellCard {
    static code = '05029';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellReaction<CardScriptEvent<'onCardAced' | 'onCardDiscarded'>>({
            triggerBefore: true,
            when: {
                onCardAced: event => event.canPrevent && isDudeCard(event.card) &&
                    event.originalLocation === 'play area' &&
                    (event.card.gamelocation === this.gamelocation ||
                        event.card.isAdjacent(this.gamelocation)),
                onCardDiscarded: event => isDudeCard(event.card) &&
                    event.originalLocation === 'play area' &&
                    (event.card.gamelocation === this.gamelocation ||
                        event.card.isAdjacent(this.gamelocation)) &&
                    event.isCasualty
            },
            cost: ability.costs.bootSelf(),
            difficulty: 8,
            onSuccess: context => {
                const resolvedAbility = requireAbility(context);
                const attachedDude = requireDude(this.parent);
                this.game.resolveGameAction(GameActions.bootCard({ card: attachedDude }), context).thenExecute(() => {
                    const saveEventHandler = context.event.handler;
                    context.replaceHandler(event => {
                        const sendHomeEvent = this.game.resolveGameAction(GameActions.sendHome({ card: requireDude(context.event.card) }), context);
                        if (!sendHomeEvent.isNull()) {
                            this.untilEndOfRound(resolvedAbility, ability => ({
                                match: requireDude(context.event.card),
                                effect: ability.effects.doesNotUnbootAtNightfall()
                            }));
                            this.game.addMessage('{0} uses {1} to save {2} and send them home booted instead', context.player, this, context.event.card);
                        }
                        else {
                            this.game.addMessage('{0} uses {1}, but {2} could not be saved because some effect prevented them from being sent home booted instead', context.player, this, context.event.card);
                            Reflect.apply(saveEventHandler, undefined, [event]);
                        }
                    });
                });
            }
        });
    }
}
export = LayOnHands;
