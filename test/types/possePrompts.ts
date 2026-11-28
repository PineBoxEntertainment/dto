import PossePrompt = require('../../server/game/gamesteps/shootout/shootoutposseprompt.js');
import ShooterPrompt = require('../../server/game/gamesteps/shootout/pickyershooterprompt.js');
import type Game = require('../../server/game/game.js');
import type Player = require('../../server/game/player.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type DudeCard = require('../../server/game/dudecard.js');
import type {PossePromptShootout} from '../../server/game/types/possePrompts.js';
export function possePrompts(game: Game, player: Player, shootout: PossePromptShootout, dude: DudeCard, card: DrawCard) {
    new PossePrompt(game, shootout, player).formPosse(player, [dude]);
    const picker = new ShooterPrompt(game, [player.name]);
    picker.pickShooter(player, dude);
    // @ts-expect-error Joining a posse requires dudes.
    new PossePrompt(game, shootout, player).formPosse(player, [card]);
    // @ts-expect-error A general physical card cannot be picked as a shooter.
    picker.pickShooter(player, card);
}
