import Move = require('../../server/game/GameActions/MoveDude.js');
import Join = require('../../server/game/GameActions/JoinPosse.js');
import Ace = require('../../server/game/GameActions/AceCard.js');
import Discard = require('../../server/game/GameActions/DiscardCard.js');
import Control = require('../../server/game/GameActions/TakeControl.js');
import type { MovementCard, MovementPlayer, MovementGame } from '../../server/game/types/movementActions.js';

export function checkMovement(card: MovementCard, player: MovementPlayer, game: MovementGame): void {
    Move.createEvent({card, targetUuid: 'townsquare', options: {isCardEffect: false}}).thenExecute(event => event.card.canJoinWithoutBooting());
    Join.createEvent({card, context: {player}}).thenExecute(event => event.card.requirementsToJoinPosse().canJoin);
    Ace.createEvent({card}).thenExecute(event => event.cardStateWhenAced);
    Discard.createEvent({card}).thenExecute(event => event.originalGameLocation);
    Control.createEvent({card, player, context: {game, player, source: card}});
    // @ts-expect-error Moves require a target location identity.
    Move.createEvent({card});
    // @ts-expect-error Boot requirements are boolean.
    Join.createEvent({card, options: {needToBoot: 'yes'}});
    // @ts-expect-error Movement events preserve card capabilities.
    Move.createEvent({card, targetUuid: 'townsquare'}).thenExecute(event => event.card.nonexistent);
}
