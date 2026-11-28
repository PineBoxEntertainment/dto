const BaseAbility = require('../../server/game/baseability.js');
const PlayTypeAbility = require('../../server/game/playTypeAbility.js');

function fixture() {
    const stack = [{ resolutionStage: 'framework' }];
    const game = { stack, allCards: [], windowName: 'high noon', currentPlayWindow: {},
        pushAbilityContext: context => stack.push(context), popAbilityContext: () => stack.pop(),
        getCurrentPlayWindowName: () => game.windowName, addMessage: () => {}, addAlert: () => {},
        getPlayers: () => [player], getPlayersInFirstPlayerOrder: () => [player],
        promptForSelect: (player, properties) => {
            game.prompt = {player, properties}; 
        },
        raiseEvent: (name, params, handler) => {
            game.event = {name, params}; handler(params); 
        },
        resolveGameAction: (action, context) => {
            game.action = action;
            game.runHandler = () => action.createEvent(context).executeHandler();
            return { thenExecute: handler => {
                game.complete = handler; 
            } };
        } };
    const player = { isSpectator: () => false, isAllowed: () => true };
    const source = { title: 'Test card' };
    const context = { game, player, source, resolutionStage: 'effect' };
    return {game, context, player, source};
}

describe('ability definition lifecycle', () => {
    it('restores the original stage and stack after a cost check throws', () => {
        const {game, context} = fixture();
        const error = new Error('cost failed');
        const ability = new BaseAbility({cost: { canPay: () => {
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
        const ability = new BaseAbility({});
        expect(ability.executeWithTemporaryContext(context, 'cost', () => result)).toBe(result);
        expect(context.resolutionStage).toBe('target');
        expect(game.stack.length).toBe(1);
    });

    it('restores context after a target availability check throws', () => {
        const {game, context} = fixture();
        context.resolutionStage = 'target';
        const error = new Error('target failed');
        const ability = new BaseAbility({});
        ability.targets = [{canResolve: ctx => {
            expect(ctx.resolutionStage).toBe('effect');
            throw error;
        }}];
        expect(() => ability.canResolveTargets(context)).toThrow(error);
        expect(context.resolutionStage).toBe('target');
        expect(game.stack.length).toBe(1);
    });

    it('skips selected costs during availability, resolution, and payment', () => {
        const {context} = fixture();
        const skipped = jasmine.createSpyObj('skipped', ['canPay', 'resolve', 'pay']);
        const paid = jasmine.createSpyObj('paid', ['canPay', 'pay']);
        paid.canPay.and.returnValue(true);
        const ability = new BaseAbility({cost: [skipped, paid], options: {skipCost: cost => cost === skipped}});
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
        const ability = new BaseAbility({cost: [action, other]});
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
        const ability = new BaseAbility({handler, options: {callback: originalCallback, skipCost: originalSkip}});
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
        const costs = [];
        const ability = new BaseAbility({cost: costs, target: 'townsquare'});
        expect(ability.cost).toBe(costs);
        expect(ability.targets[0].name).toBe('target');
        expect(ability.targets[0].autoSelect).toBe(true);
        expect(ability.targets[0].cardType).toBe('townsquare');
    });

    it('rejects conflicting game-action choices and retains choice-handler context', () => {
        const {game, context} = fixture();
        const action = {allow: () => true};
        for(const choice of [{target: {}}, {targets: {}}, {choosePlayer: true}, {chooseOpponent: true}]) {
            expect(() => new BaseAbility(Object.assign({gameAction: action}, choice))).toThrowError('Cannot use gameAction with abilities with choices');
        }
        const handler = jasmine.createSpy('choice');
        const ability = new BaseAbility({choices: {First: handler}});
        ability.executeHandler(context);
        game.runHandler();
        expect(handler).toHaveBeenCalledWith(context);
    });

    it('short-circuits unmet requirements before inspecting a missing game action', () => {
        const {context} = fixture();
        const ability = new BaseAbility({});
        ability.cannotBeUsed = true;
        expect(ability.canResolve(context)).toBe(false);
        ability.cannotBeUsed = false;
        expect(() => ability.canResolve(context)).toThrowError(TypeError);
    });

    it('retains single-card redirection identity and mutates the prompt action list', () => {
        const {game, context, player, source} = fixture();
        const onSelect = jasmine.createSpy('select');
        const actions = ['boot'];
        const properties = {gameAction: actions, onSelect};
        const ability = new BaseAbility({});
        ability.selectAnotherTarget(player, context, properties);
        expect(game.prompt.properties).toBe(properties);
        expect(actions).toEqual(['boot', 'target']);
        expect(properties.onSelect(player, source)).toBe(true);
        expect(game.event.params.cards).toBe(source);
        expect(game.event.params.properties).toBe(properties);
        expect(onSelect).toHaveBeenCalledWith(player, source);
    });

    it('retains array redirection identity and uses replacement values from the event', () => {
        const {game, context, player, source} = fixture();
        const onSelect = jasmine.createSpy('select');
        const properties = {gameAction: 'boot', onSelect};
        const ability = new BaseAbility({});
        ability.selectAnotherTarget(player, context, properties);
        const cards = [source];
        const replacement = [];
        game.raiseEvent = (name, params, handler) => {
            expect(params.cards).toBe(cards); handler({player, cards: replacement}); 
        };
        properties.onSelect(player, cards);
        expect(properties.gameAction).toEqual(['boot', 'target']);
        expect(onSelect).toHaveBeenCalledWith(player, replacement);
    });

    it('consumes usage only when cancellation requests it and resets usage independently', () => {
        const ability = new BaseAbility({});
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
        const ability = new PlayTypeAbility(game, source, {playType: ['noon', 'shootout', 'shootout:join', 'resolution', 'cheatin resolution']});
        for(const [window, cause] of [['high noon', 'noon'], ['shootout plays', 'shootout'], ['shootout resolution', 'resolution'], ['gambling', 'cheatin resolution']]) {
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
        const ability = new PlayTypeAbility(game, source, {playType: ['shootout', 'resolution']});
        game.windowName = 'shootout resolution';
        expect(ability.playTypePlayed({causedByPlayType: 'shootout'})).toBe('shootout');
        expect(ability.playTypePlayed()).toBe('resolution');
    });

    it('preserves omitted, explicit-any, empty, and invalid play-type behavior', () => {
        const {game, source, context} = fixture();
        game.currentPlayWindow = null;
        expect(new PlayTypeAbility(game, source, {}).meetsRequirements(context)).toBe(true);
        game.currentPlayWindow = {};
        expect(new PlayTypeAbility(game, source, {playType: 'any'}).meetsRequirements(context)).toBe(false);
        expect(new PlayTypeAbility(game, source, {playType: []}).meetsRequirements(context)).toBe(false);
        expect(() => new PlayTypeAbility(game, source, {playType: 'invalid'})).toThrowError('\'invalid\' is not a valid \'playType\' property');
    });

    it('checks spectator, triggering-player permissions, and missing play windows', () => {
        const {game, source, context, player} = fixture();
        const ability = new PlayTypeAbility(game, source, {playType: 'noon', triggeringPlayer: 'owner'});
        player.isAllowed = jasmine.createSpy('allowed').and.returnValue(true);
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
        const ability = new PlayTypeAbility(game, source, {options: {comboNumber: 2}});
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
