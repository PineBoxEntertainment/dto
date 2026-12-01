
import type { ActionProperties, ActionCard, ActionPlayer } from '../types/gameActions.js';

import GameAction = require('./GameAction.js');
import Shuffle = require('./Shuffle.js');

class ShuffleIntoDeck extends GameAction<ActionProperties & {cards: ActionCard | ActionCard[]}> {
    constructor() {
        super('shuffleIntoDeck');
    }

    canChangeGameState({ cards }: ActionProperties & {cards: ActionCard | ActionCard[]}) {
        return this.makeCardArray(cards).some(card => card.location !== 'draw deck');
    }

    createEvent({ cards }: ActionProperties & {cards: ActionCard | ActionCard[]}) {
        return this.event('onCardsShuffledIntoDeck', { cards: this.makeCardArray(cards) }, event => {
            const players = new Set<ActionPlayer>();

            for(const card of event.cards) {
                card.owner.moveCard(card, 'draw deck');
                players.add(card.owner);
            }

            for(const player of players) {
                event.thenAttachEvent(Shuffle.createEvent({ player }));
            }
        });
    }

    makeCardArray(cards: ActionCard | ActionCard[]) {
        if(!Array.isArray(cards)) {
            return [cards];
        }
        return cards;
    }
}

export = new ShuffleIntoDeck();
