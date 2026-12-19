import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class Scratch extends GoodsCard {
    static code = '22042';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onCardDiscarded: event => event.card.equals(this) && event.originalLocation === 'play area'
            },
            location: 'discard pile',
            handler: context => {
                context.player.redrawFromHand(1, discarded => this.game.addMessage('{0} discards {1} and draws a card thanks to {2}', context.player, discarded, this), {
                    title: this.title
                }, context);
            }
        });
        this.action({
            title: 'Noon/Shootout: Scratch',
            playType: ['noon', 'shootout:join'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose where to attach Scratch',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: (card, context) => requireDude(card).locationCard.isAdjacent(this.gamelocation) &&
                        context.player.canAttach(this, requireDude(card), 'ability')
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.player.attach(this, chosenTarget, 'ability', () => this.game.addMessage('{0} uses {1} to attach it to {2}', context.player, this, chosenTarget));
            }
        });
    }
}
export = Scratch;
