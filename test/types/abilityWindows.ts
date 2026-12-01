import BaseWindow = require('../../server/game/gamesteps/BaseAbilityWindow.js');
import ReactionWindow = require('../../server/game/gamesteps/TriggeredAbilityWindow.js');
import TraitWindow = require('../../server/game/gamesteps/TraitTriggeredAbilityWindow.js');
import Event = require('../../server/game/event.js');
import type Game = require('../../server/game/game.js');
import type {WindowAbility, WindowContext, WindowChoice} from '../../server/game/types/abilityWindows.js';
import type {StandardPlayContext} from '../../server/game/types/standardPlay.js';
export function abilityWindows(game: Game, ability: WindowAbility, context: WindowContext, plain: StandardPlayContext, choice: WindowChoice) {
    const event = new Event('custom', {});
    const window = new BaseWindow(game, {event, abilityType: 'reaction'});
    window.registerAbility(ability, event);
    window.resolveAbility(ability, context);
    new ReactionWindow(game, {event, abilityType: 'beforereaction'}).chooseAbility(choice);
    new TraitWindow(game, {event, abilityType: 'traitreaction'}).chooseAbility(context.player, choice.id);
    // @ts-expect-error A play phase cannot replace a reaction window type.
    new BaseWindow(game, {event, abilityType: 'shootout'});
    // @ts-expect-error Resolution requires the triggering event in the context.
    window.resolveAbility(ability, plain);
    // @ts-expect-error Typed window choices retain their physical source.
    void choice.card.missing;
}
