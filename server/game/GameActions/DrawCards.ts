import type { DrawProperties, ActionCard } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');
import TextHelper = require('../TextHelper.js');

class DrawCards extends GameAction<DrawProperties> {
    constructor() {
        super('drawCards');
    }

    message({ player, amount }: DrawProperties) {
        const actualAmount = player.getNumCardsToDraw(amount);
        return {
            format: 'draw {cards}',
            args: {
                cards: TextHelper.count(actualAmount, 'card')
            }
        };
    }

    canChangeGameState({ player, amount }: DrawProperties) {
        return amount > 0 && (player.getNumCardsToDraw(amount) > 0 || player.discardPile.length > 0);
    }

    createEvent({ player, amount, reason = 'ability', source, target = 'hand' }: DrawProperties) {
        const eventProps: {amount: number; cards: ActionCard[]; player: DrawProperties['player']; reason: string; source: ActionCard | undefined; target: NonNullable<DrawProperties['target']>} = {
            amount,
            cards: [],
            player,
            reason,
            source,
            target
        };

        return this.event('onCardsDrawn', eventProps, event => {
            event.cards = event.player.drawDeckAction(event.amount, card => 
                player.placeCardInPile({ card, location: event.target }));
        });
    }
}

export = new DrawCards();
