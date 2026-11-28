const AbilityResolver = require('../../server/game/gamesteps/abilityresolver.js');
const AbilityChoicePrompt = require('../../server/game/gamesteps/AbilityChoicePrompt.js');
const AbilityUsage = require('../../server/game/abilityusage.js');
const AbilityChoiceSelection = require('../../server/game/AbilityChoiceSelection.js');
const ResolvedTargets = require('../../server/game/gamesteps/ResolvedTargets.js');

function fixture() {
    const trace = [];
    const player = { incrementCheatinResPlayed: () => trace.push('cheatin'),
        handleTaoTechniques: (...args) => trace.push(['tao', ...args]) };
    const source = { title: 'Test action', location: 'play area', getType: () => 'action', hasKeyword: () => false,
        createSnapshot: () => ({title: 'Snapshot'}), resetAbilities: () => trace.push('reset'),
        owner: { moveCard: (...args) => trace.push(['move', ...args]), handlePulledCard: card => trace.push(['pull', card]) } };
    const context = {player, source, targets: new ResolvedTargets(), resolutionStage: 'effect'};
    const ability = { options: {}, usage: new AbilityUsage({}), abilitySourceType: 'card',
        isAction: () => true, isCardAbility: () => true, isPlayableActionAbility: () => false,
        playTypePlayed: () => 'noon', needsChoosePlayer: () => false,
        resolveTargets: ctx => {
            trace.push(['targets', ctx.resolutionStage]); return []; 
        },
        resolveCosts: ctx => {
            trace.push(['costs', ctx.resolutionStage]); return []; 
        },
        payCosts: (ctx, expendOnly) => trace.push(['pay', ctx.resolutionStage, expendOnly]),
        outputMessage: () => trace.push('message'), executeHandler: ctx => trace.push(['effect', ctx.resolutionStage]),
        resetKfOptions: () => trace.push('resetKF') };
    context.ability = ability;
    const framework = {resolutionStage: 'framework'};
    const game = { stack: [framework], errors: [], events: [], menus: [],
        get currentAbilityContext() {
            return this.stack[this.stack.length - 1]; 
        },
        pushAbilityContext: ctx => {
            game.stack.push(ctx); trace.push('push'); 
        },
        popAbilityContext: () => {
            game.stack.pop(); trace.push('pop'); 
        },
        markActionAsTaken: () => trace.push('action'), reportError: error => game.errors.push(error),
        raiseEvent: (name, params, handler) => {
            game.events.push({name, params}); if(handler) {
                handler(params); 
            } 
        },
        resolveEvent: event => game.events.push(event), checkWinCondition: () => trace.push('win'),
        attachmentValidityCheck: {enforceValidity: () => trace.push('validity')},
        addAlert: (...args) => trace.push(['alert', ...args]), addMessage: (...args) => trace.push(['message', ...args]),
        promptWithMenu: (...args) => game.menus.push(args) };
    return {game, ability, context, source, player, trace, framework};
}

describe('ability resolution lifecycle', () => {
    it('preserves stage order, snapshot timing, effect output, and cleanup', () => {
        const {game, ability, context, trace, framework} = fixture();
        const resolver = new AbilityResolver(game, ability, context);
        expect(resolver.continue()).toBe(true);
        expect(context.cardStateWhenInitiated).toEqual({title: 'Snapshot'});
        expect(context.causedByPlayType).toBe('noon');
        expect(trace).toEqual(['push', ['targets', 'target'], ['costs', 'cost'], ['pay', 'cost', false],
            'action', 'message', ['effect', 'effect'], 'pop', 'validity', 'win']);
        expect(game.currentAbilityContext).toBe(framework);
        expect(game.events.map(event => event.name)).toEqual(['onAbilityResolutionStarted', 'onAbilityTargetsResolution',
            'onCardAbilityInitiated', 'onCardAbilityResolved', 'onAbilityResolutionFinished']);
    });

    it('waits for a player choice and skips targets/costs when that choice is cancelled', () => {
        const {game, ability, context, trace, player} = fixture();
        const choice = new AbilityChoiceSelection({name: 'opponent', choosingPlayer: player, eligibleChoices: [player]});
        ability.needsChoosePlayer = () => true;
        ability.resolvePlayer = () => choice;
        const resolver = new AbilityResolver(game, ability, context);
        expect(resolver.continue()).toBe(false);
        expect(trace).toEqual(['push']);
        choice.cancel();
        expect(resolver.continue()).toBe(true);
        expect(trace.some(entry => Array.isArray(entry) && entry[0] === 'costs')).toBe(false);
        expect(trace.some(entry => Array.isArray(entry) && entry[0] === 'effect')).toBe(false);
    });

    it('waits for targets and publishes the resolved default target before the handler', () => {
        const {game, ability, context, player, source} = fixture();
        const choice = new AbilityChoiceSelection({name: 'target', choosingPlayer: player, eligibleChoices: [source], targetingType: 'choose'});
        ability.resolveTargets = () => [choice];
        let handlerTarget;
        ability.executeHandler = ctx => {
            handlerTarget = ctx.target; 
        };
        const resolver = new AbilityResolver(game, ability, context);
        expect(resolver.continue()).toBe(false);
        choice.resolve(source);
        expect(resolver.continue()).toBe(true);
        expect(handlerTarget).toBe(source);
        expect(game.events.find(event => event.name === 'onCardAbilityInitiated').params.targets).toEqual([source]);
    });

    it('waits for deferred costs and stops payment/effects after a failed cost', () => {
        const {game, ability, context, trace} = fixture();
        const cost = {resolved: false};
        ability.resolveCosts = () => [cost];
        const resolver = new AbilityResolver(game, ability, context);
        expect(resolver.continue()).toBe(false);
        cost.resolved = true;
        cost.value = false;
        expect(resolver.continue()).toBe(true);
        expect(trace.some(entry => Array.isArray(entry) && ['pay', 'effect'].includes(entry[0]))).toBe(false);
    });

    it('consumes usage and normal costs for a failed if-condition without executing the effect', () => {
        const {game, ability, context, trace} = fixture();
        ability.ifCondition = () => false;
        expect(new AbilityResolver(game, ability, context).continue()).toBe(true);
        expect(ability.usage.useCount).toBe(1);
        expect(trace).toContain(['pay', 'cost', false]);
        expect(trace).toContain('action');
        expect(trace.some(entry => Array.isArray(entry) && entry[0] === 'effect')).toBe(false);
    });

    it('pays only the expend-action cost after cancellation at the start of resolution', () => {
        const {game, ability, context, trace} = fixture();
        ability.cancelled = true;
        ability.cancelReason = 'abilityCancel';
        expect(new AbilityResolver(game, ability, context).continue()).toBe(true);
        expect(trace).toContain(['pay', 'cost', true]);
        expect(trace.some(entry => Array.isArray(entry) && entry[0] === 'costs')).toBe(false);
        expect(ability.cancelled).toBe(false);
    });

    it('reports errors and removes only its own current context', () => {
        const {game, ability, context, framework} = fixture();
        const error = new Error('Handler failed');
        ability.executeHandler = () => {
            throw error; 
        };
        expect(new AbilityResolver(game, ability, context).continue()).toBe(true);
        expect(game.errors).toEqual([error]);
        expect(game.currentAbilityContext).toBe(framework);
        const nested = {resolutionStage: 'effect'};
        ability.executeHandler = () => {
            game.pushAbilityContext(nested); throw error; 
        };
        expect(new AbilityResolver(game, ability, context).continue()).toBe(true);
        expect(game.currentAbilityContext).toBe(nested);
    });

    it('preserves cancelled playable-card movement and the onCardPlayed event', () => {
        const {game, ability, context, trace, source} = fixture();
        source.location = 'being played';
        source.actionPlacementLocation = 'discard pile';
        ability.cancelled = true;
        ability.cancelReason = 'abilityCancel';
        ability.isPlayableActionAbility = () => true;
        context.originalLocation = 'hand';
        expect(new AbilityResolver(game, ability, context).continue()).toBe(true);
        expect(trace).toContain(['move', source, 'discard pile']);
        const played = game.events.find(event => event.name === 'onCardPlayed');
        expect(played.card).toBe(source);
        expect(played.params.originalLocation).toBe('hand');
    });

    it('retains Tao completion and pulled-card disposal', () => {
        const {game, ability, context, trace, source} = fixture();
        source.location = 'being played';
        source.isTaoTechnique = () => true;
        ability.isPlayableActionAbility = () => true;
        context.kfDude = source;
        context.pull = {isSuccessful: true, pulledCard: source};
        expect(new AbilityResolver(game, ability, context).continue()).toBe(true);
        expect(trace).toContain(['tao', source, source, true]);
        expect(trace).toContain('resetKF');
        expect(trace).toContain(['pull', source]);
    });

    it('retains headline updates on the game or active shootout', () => {
        const {game, ability, context, source} = fixture();
        source.hasKeyword = keyword => keyword === 'headline';
        new AbilityResolver(game, ability, context).continue();
        expect(game.headlineUsed).toBe(true);
        game.shootout = {};
        new AbilityResolver(game, ability, context).continue();
        expect(game.shootout.headlineUsed).toBe(true);
    });

    it('dispatches ability choices with their original context and retains missing-choice behavior', () => {
        const {game, context, source, player} = fixture();
        const calls = [];
        const prompt = new AbilityChoicePrompt(game, context, [{text: 'First', handler: ctx => calls.push(ctx)}]);
        prompt.continue();
        expect(game.menus[0][2].activePrompt.menuTitle).toBe('Choose ability for Test action');
        expect(game.menus[0][2].source).toBeUndefined();
        expect(prompt.chooseAbilityChoice(player, 'Missing')).toBe(true);
        expect(calls).toEqual([]);
        prompt.chooseAbilityChoice(player, 'First');
        expect(calls).toEqual([context]);
        prompt.skipResolution();
        expect(source.title).toBe('Test action');
    });
});
