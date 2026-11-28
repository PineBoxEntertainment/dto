import Shootout = require('../../server/game/gamesteps/shootout.js');
import type Game = require('../../server/game/game.js');
import type Player = require('../../server/game/player.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type DudeCard = require('../../server/game/dudecard.js');
import type TownsquareCard = require('../../server/game/townsquarecard.js');
import type {ShootoutEvents, ShootoutOptions} from '../../server/game/types/shootouts.js';

export function shootoutContracts(game: Game, player: Player, dude: DudeCard, card: DrawCard, town: TownsquareCard) {
    const shootout = new Shootout(game, 'high noon', dude, card);
    shootout.addToPosse(dude);
    shootout.isInShootout(town);
    shootout.actOnPlayerPosse(player, member => member.moveToShootoutLocation({moveType: 'shootout'}));
    const result: boolean | undefined = shootout.isJob();
    const options: ShootoutOptions = {isSimulation: true};
    const event: ShootoutEvents['onShootoutPhaseFinished'] = {phase: 'shootout', shootout, winner: null};
    // @ts-expect-error Posse joins require dudes.
    shootout.addToPosse(card);
    // @ts-expect-error Send-home movement requires dudes.
    shootout.sendHome(card, {game, player});
    // @ts-expect-error Phase names are finite.
    new Shootout(game, 'combat', dude, card);
    // @ts-expect-error Simulation flags are boolean.
    options.isSimulation = 'true';
    // @ts-expect-error Phase event winners are player identities, not names.
    event.winner = 'leader';
    return {result, options, event};
}
