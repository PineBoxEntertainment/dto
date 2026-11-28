import { requireDude, requireContext, requireAbility } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
type SavedEvent = CardScriptEvent<'onCardAced' | 'onCardDiscarded'>;
function captureHandler(event: SavedEvent): (replacement: SavedEvent) => unknown {
    if(event.name === 'onCardAced') {
        const handler = event.handler;
        return replacement => replacement.name === 'onCardAced' && handler(replacement);
    }
    const handler = event.handler;
    return replacement => replacement.name === 'onCardDiscarded' && handler(replacement);
}
class LayOnHands2 extends SpellCard {
    static code = '24193';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellReaction<CardScriptEvent<'onCardAced' | 'onCardDiscarded'>>({
            triggerBefore: true,
            when: {
                onCardAced: event => event.canPrevent && isDudeCard(event.card) &&
                    event.originalLocation === 'play area' &&
                    event.card.isNearby(this.gamelocation),
                onCardDiscarded: event => isDudeCard(event.card) &&
                    event.originalLocation === 'play area' &&
                    event.card.isNearby(this.gamelocation) &&
                    event.isCasualty
            },
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(this.parent) }), context).thenExecute(() => {
                    const savedEventHandler = captureHandler(context.event);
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
                            this.game.addMessage('{0} uses {1}, but {2} could not be saved because some effect prevented to send them home booted instead', context.player, this, context.event.card);
                            savedEventHandler(event);
                        }
                    });
                });
            }
        });
    }
}
export = LayOnHands2;
