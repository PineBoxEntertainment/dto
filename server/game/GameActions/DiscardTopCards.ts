import type { SearchCard, SearchPlayer } from '../types/searchActions.js';
import type { ActionProperties } from '../types/gameActions.js';
import GameAction = require('./GameAction.js');
import DiscardCard = require('./DiscardCard.js');

class DiscardTopCards extends GameAction<ActionProperties & {player: SearchPlayer; amount: number}> {
    constructor() {
        super('discardTopCards');
    }

    canChangeGameState({ player, amount }: ActionProperties & {player: SearchPlayer; amount: number}) {
        return amount > 0 && player.drawDeck.length > 0;
    }

    createEvent({ player, amount }: ActionProperties & {player: SearchPlayer; amount: number}) {
        let params: {amount: number; player: SearchPlayer; topCards: SearchCard[]} = {
            amount,
            player,
            topCards: []
        };
        return this.event('onTopCardsDiscarded', params, event => {
            event.topCards = event.player.drawDeckAction(event.amount, card => {
                event.thenAttachEvent(
                    DiscardCard.createEvent({ card })
                );                
            });
        });
    }
}

export = new DiscardTopCards();
