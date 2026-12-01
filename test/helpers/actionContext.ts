import AbilityContext = require('../../server/game/AbilityContext.js');
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {StandardPlayContext, PlayTarget} from '../../server/game/types/standardPlay.js';
import type {EngineAbilityCosts} from '../../server/game/types/cardCosts.js';
import {game as gameFixture, player as playerFixture, card as cardFixture} from './fixtures.js';

export function actionContext(game = gameFixture(), player = playerFixture(game), source = cardFixture(player)): StandardPlayContext {
    return new AbilityContext<Game, Player, DrawCard, NonNullable<StandardPlayContext['ability']>, EngineAbilityCosts,
        Record<string, PlayTarget>>({game, player, source});
}
