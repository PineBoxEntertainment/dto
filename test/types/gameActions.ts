import Boot = require('../../server/game/GameActions/BootCard.js');
import Draw = require('../../server/game/GameActions/DrawCards.js');
import ReturnToHand = require('../../server/game/GameActions/ReturnCardToHand.js');
import type { ActionCard, ActionPlayer } from '../../server/game/types/gameActions.js';

export function checkActions(card: ActionCard, player: ActionPlayer): void {
    const booted = Boot.createEvent({card});
    const identity: ActionCard = booted.card;
    booted.thenExecute(event => event.card.booted);
    const drawn = Draw.createEvent({player, amount: 2, target: 'hand'});
    const cards: ActionCard[] = drawn.cards;
    ReturnToHand.createEvent({card}).thenExecute(event => event.cardStateWhenReturned);
    // @ts-expect-error Card actions require a card.
    Boot.createEvent({player});
    // @ts-expect-error Amounts are numeric.
    Draw.createEvent({player, amount: 'two'});
    // @ts-expect-error Draw destinations use known card locations.
    Draw.createEvent({player, amount: 1, target: 'mars'});
    // @ts-expect-error Event payloads are checked by name.
    Boot.event('onCardBooted', {player}, () => true);
    void identity;
    void cards;
}
