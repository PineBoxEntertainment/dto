import TechniqueAction = require('../../server/game/techniqueaction.js');
import type Game = require('../../server/game/game.js');
import type Player = require('../../server/game/player.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type DudeCard = require('../../server/game/dudecard.js');

export function techniqueContracts(game: Game, player: Player, source: DrawCard, dude: DudeCard) {
    const action = new TechniqueAction(game, source, {
        onSuccess: context => {
            context.pull.pulledCard.getShortSummary();
            context.source.getType();
            // @ts-expect-error Pull values are numeric.
            context.pull.pulledValue = '4';
        },
        combo: context => context.kfDude.isKungFu()
    });
    const context = action.createContext(player);
    context.kfDude = dude;
    action.options.kfDude = dude;
    // @ts-expect-error Performers require dude capabilities.
    context.kfDude = source;
    // @ts-expect-error Success callbacks are required.
    new TechniqueAction(game, source, {combo: () => true});
    return action;
}
