import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type {EventNode} from '../../server/game/types/events.js';
import type {ResolverContext, ResolverAbility, ResolverGame, ResolutionEvents, CostResolution} from '../../server/game/types/resolution.js';
import {game as gameFixture, player as playerFixture} from '../helpers/fixtures.js';

import {defined} from '../helpers/assertions.js';
import DudeCard = require('../../server/game/dudecard.js');
import Event = require('../../server/game/event.js');
type Choices = Record<string, DudeCard>;
type Context = ResolverContext<DudeCard, Player, Choices> & {source: DudeCard};
import AbilityResolver = require('../../server/game/gamesteps/abilityresolver.js');
import AbilityChoicePrompt = require('../../server/game/gamesteps/AbilityChoicePrompt.js');
import AbilityUsage = require('../../server/game/abilityusage.js');
import AbilityChoiceSelection = require('../../server/game/AbilityChoiceSelection.js');
import ResolvedTargets = require('../../server/game/gamesteps/ResolvedTargets.js');

function fixture() {
    const trace: unknown[] = [];
    const engine = gameFixture(), player = playerFixture(engine), owner = playerFixture(engine, 'owner');
    player.incrementCheatinResPlayed = () => {
        trace.push('cheatin');
    };
    player.handleTaoTechniques = (...args) => {
        trace.push(['tao', ...args]);
    };
    owner.moveCard = (...args) => {
        trace.push(['move', ...args]);
    };
    owner.handlePulledCard = card => {
        trace.push(['pull', card]);
    };
    const source = Object.assign(new DudeCard(owner, {title: 'Test action', type_code: 'dude'}), {isTaoTechnique: () => false});
    source.getType = () => 'action'; source.location = 'play area'; source.hasKeyword = () => false;
    const snapshot = new DudeCard(owner, {title: 'Snapshot', type_code: 'dude'});
    spyOn(source, 'createSnapshot').and.returnValue(snapshot);
    source.resetAbilities = () => {
        trace.push('reset');
    };
    const context: Context = {player, source, targets: new ResolvedTargets<Choices, Player>(), resolutionStage: 'effect'};
    const ability: ResolverAbility<Context, DudeCard, Player, Choices> & {usage: AbilityUsage; resetKfOptions(): void} = {
        options: {}, usage: new AbilityUsage({}), abilitySourceType: 'card',
        isAction: () => true, isCardAbility: () => true, isPlayableActionAbility: () => false,
        playTypePlayed: () => 'noon', needsChoosePlayer: () => false, resolvePlayer: () => undefined,
        resolveTargets: ctx => {
            trace.push(['targets', ctx.resolutionStage]); return [];
        },
        resolveCosts: ctx => {
            trace.push(['costs', ctx.resolutionStage]); return [];
        },
        payCosts: (ctx, expendOnly) => trace.push(['pay', ctx.resolutionStage, expendOnly]),
        outputMessage: () => trace.push('message'), executeHandler: ctx => trace.push(['effect', ctx.resolutionStage]),
        resetKfOptions: () => {
            trace.push('resetKF');
        }
    };
    context.ability = ability;
    const framework = {resolutionStage: 'framework'};
    const stack: unknown[] = [framework], errors: unknown[] = [], events: EventNode[] = [];
    const menus: Parameters<Game['promptWithMenu']>[] = [];
    type Events = ResolutionEvents<DudeCard, Player, Context, typeof ability, Choices>;
    const game = {
        stack, errors, events, menus, headlineUsed: false,
        isSolo: () => false, getPlayers: () => [player],
        getPlayerByName: (name: string) => name === player.name ? player : undefined,
        queueStep: () => {
            throw new Error('Unexpected queued choice step');
        },
        shootout: undefined as {headlineUsed?: boolean} | undefined,
        get currentAbilityContext() {
            return stack[stack.length - 1];
        },
        pushAbilityContext: (ctx: unknown) => {
            stack.push(ctx); trace.push('push');
        },
        popAbilityContext: () => {
            stack.pop(); trace.push('pop');
        },
        markActionAsTaken: () => trace.push('action'), reportError: (error: unknown) => {
            errors.push(error);
        },
        raiseEvent: <Name extends keyof Events>(name: Name, params: Events[Name], handler?: (event: Event<Events[Name]> & Events[Name]) => unknown) => {
            const event = new Event(name, params).withPayload(); events.push(event); handler?.(event);
        },
        resolveEvent: (event: EventNode) => events.push(event), checkWinCondition: () => trace.push('win'),
        attachmentValidityCheck: {enforceValidity: () => trace.push('validity')},
        addAlert: (...args: unknown[]) => trace.push(['alert', ...args]), addMessage: (...args: unknown[]) => trace.push(['message', ...args]),
        promptWithMenu: (...args: Parameters<Game['promptWithMenu']>) => menus.push(args)
    };
    game satisfies ResolverGame<DudeCard, Player, Context, typeof ability, Choices>;
    return {game, ability, context, source, player, trace, framework, snapshot};
}

describe('ability resolution lifecycle', () => {
    it('preserves stage order, snapshot timing, effect output, and cleanup', () => {
        const {game, ability, context, trace, framework, snapshot} = fixture();
        const resolver = new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context);
        expect(resolver.continue()).toBe(true);
        expect(context.cardStateWhenInitiated).toBe(snapshot);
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
        const resolver = new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context);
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
        let handlerTarget: Context['target'];
        ability.executeHandler = ctx => {
            handlerTarget = ctx.target;
        };
        const resolver = new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context);
        expect(resolver.continue()).toBe(false);
        choice.resolve(source);
        expect(resolver.continue()).toBe(true);
        expect(handlerTarget).toBe(source);
        const event = defined(game.events.find(event => event.name === 'onCardAbilityInitiated'));
        const params = defined(event.params);
        expect('targets' in params ? params.targets : undefined).toEqual([source]);
    });

    it('waits for deferred costs and stops payment/effects after a failed cost', () => {
        const {game, ability, context, trace} = fixture();
        const cost: CostResolution = {resolved: false};
        ability.resolveCosts = () => [cost];
        const resolver = new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context);
        expect(resolver.continue()).toBe(false);
        cost.resolved = true;
        cost.value = false;
        expect(resolver.continue()).toBe(true);
        expect(trace.some(entry => Array.isArray(entry) && ['pay', 'effect'].includes(entry[0]))).toBe(false);
    });

    it('consumes usage and normal costs for a failed if-condition without executing the effect', () => {
        const {game, ability, context, trace} = fixture();
        ability.ifCondition = () => false;
        expect(new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context).continue()).toBe(true);
        expect(ability.usage.useCount).toBe(1);
        expect(trace).toContain(['pay', 'cost', false]);
        expect(trace).toContain('action');
        expect(trace.some(entry => Array.isArray(entry) && entry[0] === 'effect')).toBe(false);
    });

    it('pays only the expend-action cost after cancellation at the start of resolution', () => {
        const {game, ability, context, trace} = fixture();
        ability.cancelled = true;
        ability.cancelReason = 'abilityCancel';
        expect(new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context).continue()).toBe(true);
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
        expect(new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context).continue()).toBe(true);
        expect(game.errors).toEqual([error]);
        expect(game.currentAbilityContext).toBe(framework);
        const nested = {resolutionStage: 'effect'};
        ability.executeHandler = () => {
            game.pushAbilityContext(nested); throw error;
        };
        expect(new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context).continue()).toBe(true);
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
        expect(new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context).continue()).toBe(true);
        expect(trace).toContain(['move', source, 'discard pile']);
        const played = defined(game.events.find(event => event.name === 'onCardPlayed'));
        expect(played.card).toBe(source);
        const params = defined(played.params);
        expect('originalLocation' in params ? params.originalLocation : undefined).toBe('hand');
    });

    it('retains Tao completion and pulled-card disposal', () => {
        const {game, ability, context, trace, source} = fixture();
        source.location = 'being played';
        Object.assign(source, {isTaoTechnique: () => true});
        ability.isPlayableActionAbility = () => true;
        context.kfDude = source;
        context.pull = {isSuccessful: true, pulledCard: source};
        expect(new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context).continue()).toBe(true);
        expect(trace).toContain(['tao', source, source, true]);
        expect(trace).toContain('resetKF');
        expect(trace).toContain(['pull', source]);
    });

    it('retains headline updates on the game or active shootout', () => {
        const {game, ability, context, source} = fixture();
        source.hasKeyword = keyword => keyword === 'headline';
        new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context).continue();
        expect(game.headlineUsed).toBe(true);
        game.shootout = {};
        new AbilityResolver<DudeCard, Player, Choices, Context, typeof ability, typeof game>(game, ability, context).continue();
        expect(game.shootout.headlineUsed).toBe(true);
    });

    it('dispatches ability choices with their original context and retains missing-choice behavior', () => {
        const {game, context, source, player} = fixture();
        const calls: Context[] = [];
        const prompt = new AbilityChoicePrompt<DudeCard, Player, Context, typeof game>(game, context, [{text: 'First', handler: ctx => calls.push(ctx)}]);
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
