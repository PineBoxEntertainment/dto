import CardReaction = require('../../server/game/cardreaction.js');
import TriggeredAbilityContext = require('../../server/game/TriggeredAbilityContext.js');
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type TownsquareCard from '../../server/game/townsquarecard.js';
import type {AbilityTriggerEvent} from '../../server/game/types/triggeredAbilities.js';
import type {WindowAbility, WindowContext} from '../../server/game/types/abilityWindows.js';
import type {EngineAbilityCosts} from '../../server/game/types/cardCosts.js';
import {game as gameFixture, player as playerFixture, card as cardFixture} from './fixtures.js';
import {spyMethods} from './spies.js';

export function reaction(game = gameFixture(), card = cardFixture(playerFixture(game))) {
    const ability = new CardReaction<DrawCard | TownsquareCard, Player, AbilityTriggerEvent, Game, string, DrawCard>(
        game, card, {when: {custom: () => true}, handler: () => true});
    return spyMethods(ability, ['createContext', 'getTitle', 'canResolve', 'isTriggeredByEvent']);
}

export function reactionContext(game: Game, player: Player, source: DrawCard, ability: WindowAbility, event: AbilityTriggerEvent): WindowContext {
    return new TriggeredAbilityContext<Game, Player, DrawCard, WindowAbility, AbilityTriggerEvent, EngineAbilityCosts,
        Record<string, DrawCard | TownsquareCard>>({game, player, source, ability, event});
}
