import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class AnalyticalCognisizer extends GoodsCard {
    static code = '20040';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction<CardScriptEvent<'onGadgetInvented'>>({
            when: {
                onGadgetInvented: event => this.equals(event.gadget)
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: context.event.scientist }), context);
                context.player.drawCardsToHand(1, context);
            }
        });
        this.reaction<CardScriptEvent<'onCardPulled'>>({
            title: 'Analytical Cognisizer',
            triggerBefore: true,
            when: {
                onCardPulled: event => event.props.pullingDude && event.props.source &&
                    event.props.source.hasKeyword('gadget') &&
                    event.props.pullingDude.isNearby(this.gamelocation)
            },
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand<import('../../types/cardScripts.js').ScriptReactionContext<CardScriptEvent<'onCardPulled'>>>((card, context) => card.getType() === 'goods' &&
                    context.event.props.source !== card)
            ],
            message: context => this.game.addMessage('{0} uses {1} and discards {2} from hand to change pull suit to Hearts', context.player, this, context.costs.discardFromHand),
            handler: context => {
                const savedEventHandler = context.event.handler;
                context.replaceHandler(event => {
                    if (event.suit) {
                        event.suit = 'Hearts';
                    }
                    savedEventHandler(event);
                });
            }
        });
    }
}
export = AnalyticalCognisizer;
