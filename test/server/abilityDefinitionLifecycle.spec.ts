import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {PlayTarget, StandardPlayContext} from '../../server/game/types/standardPlay.js';
import type {AbilityCost, AbilityGameAction, RedirectTargetProperties, RedirectTargetEvent} from '../../server/game/types/abilityDefinitions.js';
import type {TargetValue} from '../../server/game/types/abilities.js';

import AbilityTarget = require('../../server/game/AbilityTarget.js');
import PlayWindow = require('../../server/game/gamesteps/playwindow.js');
import Event = require('../../server/game/event.js');
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {actionContext} from '../helpers/actionContext.js';
import {spyMethods, spyObject} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
type Context = StandardPlayContext;
type RedirectProperties = RedirectTargetProperties<PlayTarget, Player, Context, TargetValue<PlayTarget>>;
type RedirectPayload = RedirectTargetEvent<Player, TargetValue<PlayTarget>, RedirectProperties>;
import BaseAbility = require('../../server/game/baseability.js');
import PlayTypeAbility = require('../../server/game/playTypeAbility.js');

function fixture() {
    const original = spyMethods(gameFixture(), ['promptForSelect', 'raiseEvent', 'resolveGameAction']);
    const game = Object.assign(original, {
        stack: original.abilityContextStack, windowName: 'high noon',
        prompt: undefined as {player: Player; properties: RedirectProperties} | undefined,
        redirectEvent: undefined as {name: string; params: RedirectPayload} | undefined,
        runHandler: (): void => {
            throw new Error('No action queued');
        },
        complete: (): void => {
            throw new Error('No completion queued');
        }
    });
    const player = spyMethods(playerFixture(game), ['isAllowed']); player.isAllowed.and.returnValue(true);
    const source = cardFixture(player, {title: 'Test card'});
    game.playersAndSpectators[player.name] = player;
    game.currentPlayWindow = new PlayWindow<DrawCard, Player, Game>(game, 'high noon', 'Act');
    game.getCurrentPlayWindowName = () => game.windowName;
    const context = actionContext(game, player, source); context.resolutionStage = 'effect';
    game.promptForSelect.and.callFake((player: Player, properties: RedirectProperties) => {
        game.prompt = {player, properties};
    });
    game.raiseEvent.and.callFake((name: string, params: RedirectPayload, handler: (event: RedirectPayload) => unknown) => {
        game.redirectEvent = {name, params}; handler(new Event(name, params).withPayload());
    });
    game.resolveGameAction.and.callFake((action: AbilityGameAction<Context>, context: Context) => {
        const event = action.createEvent(context);
        game.runHandler = () => {
            event.executeHandler();
        };
        const pending = new Event('completion', {});
        pending.thenExecute = handler => {
            game.complete = () => {
                handler(pending);
            }; return pending;
        };
        return pending;
    });
    return {game, context, player, source};
}

describe('ability definition lifecycle', () => {
    it('restores the original stage and stack after a cost check throws', () => {
        const {game, context} = fixture();
        const error = new Error('cost failed');
        const ability = new BaseAbility<PlayTarget, Player, Context>({cost: { pay: () => {}, canPay: () => {
            expect(context.resolutionStage).toBe('cost');
            expect(game.stack[1]).toBe(context);
            throw error;
        } }});
        expect(() => ability.canPayCosts(context)).toThrow(error);
        expect(context.resolutionStage).toBe('effect');
        expect(game.stack.length).toBe(1);
    });

    it('restores a nested stage and returns the callback result unchanged', () => {
        const {game, context} = fixture();
        context.resolutionStage = 'target';
        const result = {};
        const ability = new BaseAbility<PlayTarget, Player, Context>({});
        expect(ability.executeWithTemporaryContext(context, 'cost', () => result)).toBe(result);
        expect(context.resolutionStage).toBe('target');
        expect(game.stack.length).toBe(1);
    });

    it('restores context after a target availability check throws', () => {
        const {game, context} = fixture();
        context.resolutionStage = 'target';
        const error = new Error('target failed');
        const ability = new BaseAbility<PlayTarget, Player, Context>({});
        const target = AbilityTarget.create<PlayTarget, Player, Context>('target', {});
        spyOn(target, 'canResolve').and.callFake((ctx: Context) => {
            expect(ctx.resolutionStage).toBe('effect'); throw error;
        });
        ability.targets = [target];
        expect(() => ability.canResolveTargets(context)).toThrow(error);
        expect(context.resolutionStage).toBe('target');
        expect(game.stack.length).toBe(1);
    });

    it('skips selected costs during availability, resolution, and payment', () => {
        const {context} = fixture();
        const skipped = spyObject('skipped', ['canPay', 'resolve', 'pay']);
        const paid = spyObject('paid', ['canPay', 'pay']);
        paid.canPay.and.returnValue(true);
        const ability = new BaseAbility<PlayTarget, Player, Context>({cost: [skipped, paid], options: {skipCost: cost => cost === skipped}});
        expect(ability.canPayCosts(context)).toBe(true);
        expect(ability.resolveCosts(context)).toEqual([{resolved: true, value: true}, {resolved: true, value: true}]);
        ability.payCosts(context);
        expect(skipped.canPay).not.toHaveBeenCalled();
        expect(skipped.resolve).not.toHaveBeenCalled();
        expect(skipped.pay).not.toHaveBeenCalled();
        expect(paid.pay).toHaveBeenCalledWith(context);
    });

    it('pays only expend-action costs when requested and retains reversible costs', () => {
        const {context} = fixture();
        const action = { name: 'expendAction', canPay: () => true, pay: jasmine.createSpy('action pay') };
        const other = { name: 'boot', canPay: () => true, pay: jasmine.createSpy('boot pay'),
            canUnpay: () => true, unpay: jasmine.createSpy('unpay') };
        const ability = new BaseAbility<PlayTarget, Player, Context>({cost: [action, other]});
        ability.payCosts(context, true);
        expect(action.pay).toHaveBeenCalledWith(context);
        expect(other.pay).not.toHaveBeenCalled();
        expect(ability.canUnpayCosts(context)).toBe(false);
        ability.cost = [other];
        expect(ability.canUnpayCosts(context)).toBe(true);
        ability.unpayCosts(context);
        expect(other.unpay).toHaveBeenCalledWith(context);
    });

    it('resets the default callback and skip-cost options after deferred completion', () => {
        const {game, context} = fixture();
        const originalCallback = jasmine.createSpy('default callback');
        const originalSkip = () => false;
        const currentCallback = jasmine.createSpy('current callback');
        const handler = jasmine.createSpy('handler');
        const ability = new BaseAbility<PlayTarget, Player, Context>({handler, options: {callback: originalCallback, skipCost: originalSkip}});
        ability.options.callback = currentCallback;
        ability.options.skipCost = () => true;
        ability.options.comboNumber = 2;
        ability.executeHandler(context);
        expect(currentCallback).not.toHaveBeenCalled();
        game.runHandler();
        game.complete();
        expect(handler).toHaveBeenCalledWith(context);
        expect(currentCallback).toHaveBeenCalledWith(ability);
        expect(originalCallback).not.toHaveBeenCalled();
        expect(ability.options.callback).toBe(originalCallback);
        expect(ability.options.skipCost).toBe(originalSkip);
        expect(ability.options.comboNumber).toBe(2);
    });

    it('keeps the cost array identity and normalizes special target shorthand', () => {
        const costs: AbilityCost<Context>[] = [];
        const ability = new BaseAbility<PlayTarget, Player, Context>({cost: costs, target: 'townsquare'});
        expect(ability.cost).toBe(costs);
        expect(ability.targets[0].name).toBe('target');
        expect(ability.targets[0].autoSelect).toBe(true);
        expect(ability.targets[0].cardType).toBe('townsquare');
    });

    it('rejects conflicting game-action choices and retains choice-handler context', () => {
        const {game, context} = fixture();
        const action = {allow: () => true, createEvent: () => new Event('action', {})};
        for(const choice of [{target: {}}, {targets: {}}, {choosePlayer: true}, {chooseOpponent: true}]) {
            expect(() => new BaseAbility<PlayTarget, Player, Context>(Object.assign({gameAction: action}, choice))).toThrowError('Cannot use gameAction with abilities with choices');
        }
        const handler = jasmine.createSpy('choice');
        const ability = new BaseAbility<PlayTarget, Player, Context>({choices: {First: handler}});
        ability.executeHandler(context);
        game.runHandler();
        expect(handler).toHaveBeenCalledWith(context);
    });

    it('short-circuits unmet requirements before inspecting a missing game action', () => {
        const {context} = fixture();
        const ability = new BaseAbility<PlayTarget, Player, Context>({});
        ability.cannotBeUsed = true;
        expect(ability.canResolve(context)).toBe(false);
        ability.cannotBeUsed = false;
        expect(() => ability.canResolve(context)).toThrowError(TypeError);
    });

    it('retains single-card redirection identity and mutates the prompt action list', () => {
        const {game, context, player, source} = fixture();
        const onSelect = jasmine.createSpy('select');
        const actions: string[] = ['boot'];
        const properties: RedirectProperties = {gameAction: actions, onSelect};
        const ability = new BaseAbility<PlayTarget, Player, Context>({});
        ability.selectAnotherTarget(player, context, properties);
        expect(defined(game.prompt).properties).toBe(properties);
        expect(actions).toEqual(['boot', 'target']);
        expect(defined(properties.onSelect)(player, source)).toBe(true);
        expect(defined(game.redirectEvent).params.cards).toBe(source);
        expect(defined(game.redirectEvent).params.properties).toBe(properties);
        expect(onSelect).toHaveBeenCalledWith(player, source);
    });

    it('retains array redirection identity and uses replacement values from the event', () => {
        const {game, context, player, source} = fixture();
        const onSelect = jasmine.createSpy('select');
        const properties: RedirectProperties = {gameAction: 'boot', onSelect};
        const ability = new BaseAbility<PlayTarget, Player, Context>({});
        ability.selectAnotherTarget(player, context, properties);
        const cards = [source];
        const replacement: PlayTarget[] = [];
        game.raiseEvent.and.callFake((name: string, params: RedirectPayload, handler: (event: RedirectPayload) => unknown) => {
            expect(params.cards).toBe(cards); handler(new Event(name, {ability: params.ability, player, cards: replacement, properties: params.properties}).withPayload());
        });
        defined(properties.onSelect)(player, cards);
        expect(properties.gameAction).toEqual(['boot', 'target']);
        expect(onSelect).toHaveBeenCalledWith(player, replacement);
    });

    it('consumes usage only when cancellation requests it and resets usage independently', () => {
        const ability = new BaseAbility<PlayTarget, Player, Context>({});
        ability.cancel();
        expect(ability.cancelled).toBe(true);
        expect(ability.cancelReason).toBeUndefined();
        expect(ability.usage.useCount).toBe(0);
        ability.cancel(true);
        expect(ability.cancelReason).toBe('abilityCancel');
        expect(ability.usage.useCount).toBe(1);
        ability.resetAbilityUsage();
        expect(ability.usage.useCount).toBe(0);
    });
});

describe('play-type ability lifecycle', () => {
    it('matches the active play window and preserves play-type precedence', () => {
        const {game, source, context} = fixture();
        const ability = new PlayTypeAbility<PlayTarget, Player, Game, string, DrawCard>(game, source, {playType: ['noon', 'shootout', 'shootout:join', 'resolution', 'cheatin resolution']});
        for(const [window, cause] of [['high noon', 'noon'], ['shootout plays', 'shootout'], ['shootout resolution', 'resolution'], ['gambling', 'cheatin resolution']] as const) {
            game.windowName = window;
            expect(ability.meetsRequirements(context)).toBe(true);
            expect(ability.playTypePlayed()).toBe(cause);
        }
        game.windowName = 'nightfall';
        expect(ability.meetsRequirements(context)).toBe(false);
        expect(ability.playTypePlayed()).toBeUndefined();
    });

    it('preserves the initiating cause across a change of play window', () => {
        const {game, source} = fixture();
        const ability = new PlayTypeAbility<PlayTarget, Player, Game, string, DrawCard>(game, source, {playType: ['shootout', 'resolution']});
        game.windowName = 'shootout resolution';
        expect(ability.playTypePlayed({causedByPlayType: 'shootout'})).toBe('shootout');
        expect(ability.playTypePlayed()).toBe('resolution');
    });

    it('preserves omitted, explicit-any, empty, and invalid play-type behavior', () => {
        const {game, source, context} = fixture();
        game.currentPlayWindow = null;
        expect(new PlayTypeAbility<PlayTarget, Player, Game, string, DrawCard>(game, source, {}).meetsRequirements(context)).toBe(true);
        game.currentPlayWindow = new PlayWindow<DrawCard, Player, Game>(game, 'high noon', 'Act');
        expect(new PlayTypeAbility<PlayTarget, Player, Game, string, DrawCard>(game, source, {playType: 'any'}).meetsRequirements(context)).toBe(false);
        expect(new PlayTypeAbility<PlayTarget, Player, Game, string, DrawCard>(game, source, {playType: []}).meetsRequirements(context)).toBe(false);
        expect(() => Reflect.construct(PlayTypeAbility, [game, source, {playType: 'invalid'}])).toThrowError('\'invalid\' is not a valid \'playType\' property');
    });

    it('checks spectator, triggering-player permissions, and missing play windows', () => {
        const {game, source, context, player} = fixture();
        const ability = new PlayTypeAbility<PlayTarget, Player, Game, string, DrawCard>(game, source, {playType: 'noon', triggeringPlayer: 'owner'});
        player.isAllowed.and.returnValue(true);
        expect(ability.meetsRequirements(context)).toBe(true);
        expect(player.isAllowed).toHaveBeenCalledWith(source, 'owner');
        player.isSpectator = () => true;
        expect(ability.meetsRequirements(context)).toBe(false);
        player.isSpectator = () => false;
        player.isAllowed.and.returnValue(false);
        expect(ability.meetsRequirements(context)).toBe(false);
        player.isAllowed.and.returnValue(true);
        game.currentPlayWindow = null;
        expect(ability.meetsRequirements(context)).toBe(false);
    });

    it('creates contexts retaining identities, combo number, and mutable target storage', () => {
        const {game, source, player} = fixture();
        const ability = new PlayTypeAbility<PlayTarget, Player, Game, string, DrawCard>(game, source, {options: {comboNumber: 2}});
        // resetOptions copies only skipCost/callback from defaults. Combo state
        // is populated on the mutable options object by the activation path.
        expect(ability.options.comboNumber).toBeUndefined();
        ability.options.comboNumber = 2;
        const context = ability.createContext(player);
        expect(context.game).toBe(game);
        expect(context.player).toBe(player);
        expect(context.source).toBe(source);
        expect(context.ability).toBe(ability);
        expect(context.comboNumber).toBe(2);
        expect(context.targets.getTargets()).toEqual([]);
    });
});
