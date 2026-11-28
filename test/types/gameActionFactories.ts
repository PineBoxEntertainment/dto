import GameActions = require('../../server/game/GameActions/index.js');
import DrawCard = require('../../server/game/drawcard.js');
import DudeCard = require('../../server/game/dudecard.js');
import type { CardActionContext } from '../../server/game/types/cardActions.js';
import type Player = require('../../server/game/player.js');
import type Game = require('../../server/game/game.js');
import type TownsquareCard = require('../../server/game/townsquarecard.js');

type Context = CardActionContext<DrawCard | TownsquareCard, Player, Game, string, DrawCard>;
export function checkFactories(card: DrawCard, dude: DudeCard, context: Context) {
    GameActions.putIntoPlay({card});
    GameActions.takeControl({card, player: context.player, context});
    const boot = GameActions.bootCard({card});
    boot.createEvent(undefined).thenExecute(event => event.card.modifyGhostRock(1));
    GameActions.addBounty({card: dude, amount: 2}).thenExecute(event => event.bounty.toFixed());
    const move = GameActions.moveDude((context: Context) => ({card: dude, targetUuid: context.source.uuid}));
    move.createEvent(context).card.canJoinWithoutBooting();
    move.then(_parent => ({handler: then => then.parentContext.source.uuid + then.event.target}));
    GameActions.search({handler: (_cards, context) => context.source.uuid});
    GameActions.choose({Boot: context => context.source.uuid});
    GameActions.simultaneously([move]).createEvent(context);
    // @ts-expect-error Factories reject misspelled properties.
    GameActions.bootCard({crad: card});
    // @ts-expect-error Bounty actions require a bounty-bearing card.
    GameActions.addBounty({card});
    // @ts-expect-error Movement requires a destination.
    GameActions.moveDude({card: dude});
    // @ts-expect-error Callback properties require an ability context.
    move.createEvent(undefined);
    // @ts-expect-error Event callbacks retain the action-specific payload.
    boot.thenExecute(event => event.bounty);
    // @ts-expect-error Search callbacks retain physical sources.
    GameActions.search({handler: (_cards, context) => context.source.missing});
}
