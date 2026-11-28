import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import OutfitCard = require('../../outfitcard.js');
class MorganStables extends OutfitCard {
    static code = '11003';
    private movementAbility(event: CardScriptEvent<'onDudeMoved'>): object | undefined {
        const context = event.options.context;
        if (!context) {
            return;
        }
        const ability: unknown = Reflect.get(context, 'ability');
        return ability && typeof ability === 'object' ? ability : undefined;
    }
    private movementPlayType(event: CardScriptEvent<'onDudeMoved'>): unknown {
        const ability = this.movementAbility(event);
        if (!ability) {
            return;
        }
        const getPlayType = Reflect.get(ability, 'playTypePlayed');
        return typeof getPlayType === 'function' ? Reflect.apply(getPlayType, ability, []) : undefined;
    }
    private wasControlledCardPlay(event: CardScriptEvent<'onDudeMoved'>): boolean {
        const player = event.options.context?.player, ability = this.movementAbility(event);
        if (!player || typeof player !== 'object' || !ability) {
            return false;
        }
        const id: unknown = Reflect.get(player, 'id'), isCardAbility = Reflect.get(ability, 'isCardAbility');
        return (typeof id === 'string' || typeof id === 'number') && !!this.controller.equals({ id }) &&
            typeof isCardAbility === 'function' && !!Reflect.apply(isCardAbility, ability, []) &&
            ['shootout', 'shootout:join', 'noon'].some(type => type === this.movementPlayType(event));
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            effect: [
                ability.effects.reduceFirstCardCostEachRound(1, card => card.hasKeyword('horse'))
            ]
        });
        this.reaction<CardScriptEvent<'onDudeMoved'>>({
            title: 'React: Morgan Stables',
            when: {
                onDudeMoved: event => this.controller.equals(event.card.controller) && this.wasControlledCardPlay(event)
            },
            cost: ability.costs.bootSelf(),
            handler: context => {
                context.player.drawCardsToHand(1, context).thenExecute(() => {
                    context.player.discardFromHand(1, discarded => {
                        this.game.addMessage('{0} uses {1} to draw a card and discard {2}', context.player, this, discarded);
                        let title = 'Make another play';
                        if (this.movementPlayType(context.event) === 'noon') {
                            title += ' (cannot be Actin\')';
                        }
                        this.game.makePlayOutOfOrder(context.player, this, {
                            title,
                            noCancelButton: true,
                            buttons: [
                                { text: 'Pass', method: 'onPassOutOfOrder' }
                            ]
                        });
                    }, {}, context);
                });
            }
        });
    }
}
export = MorganStables;
