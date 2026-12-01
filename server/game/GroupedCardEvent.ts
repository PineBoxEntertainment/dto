import Event = require('./event');
import type { EventNode } from './types/events';

class GroupedCardEvent<Card = unknown, Payload extends object = Record<string, never>> extends Event<Payload & { cards: Card[] }> {
    declare cards: Card[];
    removeCard(card: unknown): void {
        this.cards = this.cards.filter(c => c !== card);

        const primaryEvents = this.childEvents.map(event => event.getPrimaryEvent());
        for(const event of primaryEvents) {
            if(event && event.card === card) {
                event.cancel();
            }
        }

        if(this.cards.length === 0) {
            this.cancel();
        }
    }

    replaceCards(newCards: Card[]): void {
        if(newCards.length !== this.childEvents.length) {
            return;
        }

        let index = 0;

        for(const card of newCards) {
            this.childEvents[index].card = card;
            ++index;
        }

        this.cards = newCards;
    }

    onChildCancelled(event: EventNode): void {
        super.onChildCancelled(event);
        this.removeCard(event.card);
    }
}

export = GroupedCardEvent;
