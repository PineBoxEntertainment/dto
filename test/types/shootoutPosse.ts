import Posse = require('../../server/game/gamesteps/shootout/shootoutposse.js');
import DrawHand = require('../../server/game/gamesteps/shootout/drawhandprompt.js');
import type DudeCard = require('../../server/game/dudecard.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type Player = require('../../server/game/player.js');
import type Game = require('../../server/game/game.js');
import type {NumericStat} from '../../server/game/types/physicalCards.js';
export function shootoutPosse(posse: Posse, dude: DudeCard, card: DrawCard, player: Player, game: Game) {
    posse.addToPosse(dude);
    posse.pickShooter(dude);
    const bonus: NumericStat = posse.getStudBonus();
    const shooter: DudeCard | 0 | undefined = posse.findShooter();
    posse.getCards(card => card.uuid === dude.uuid);
    const hand = new DrawHand<DrawCard, Player, Game>(game, [{player, number: 5, redraw: null}]);
    hand.onCardClicked(player, card);
    // @ts-expect-error A physical card without dude skills cannot join as a dude.
    posse.addToPosse(card);
    // @ts-expect-error Redraw counts retain numeric/null values.
    new DrawHand<DrawCard, Player, Game>(game, [{player, number: 5, redraw: 'two'}]);
    // @ts-expect-error The picker may return a sentinel or have no matching shooter.
    const required: DudeCard = posse.findShooter();
    void [bonus, shooter, required];
}
