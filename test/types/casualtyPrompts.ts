import Flee = require('../../server/game/gamesteps/shootout/runorgunprompt.js');
import Casualties = require('../../server/game/gamesteps/shootout/takeyerlumpsprompt.js');
import type Game = require('../../server/game/game.js');
import type Player = require('../../server/game/player.js');
import type DudeCard = require('../../server/game/dudecard.js');
import type DrawCard = require('../../server/game/drawcard.js');
export function casualtyPrompts(game: Game, player: Player, dude: DudeCard, card: DrawCard) {
    const flee = new Flee(game);
    const context = {game, player};
    flee.flee([dude], context, {isCardEffect: false});
    const casualties = new Casualties(game);
    casualties.coverCasualty(player, card, 'discard');
    casualties.validateCasualty(player, dude, 'ace');
    // @ts-expect-error Fleeing requires dudes.
    flee.flee([card], context, {});
    // @ts-expect-error Casualty types are finite.
    casualties.coverCasualty(player, dude, 'destroy');
}
