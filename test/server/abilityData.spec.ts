import { EventEmitter } from 'node:events';
import AbilityContext = require('../../server/game/AbilityContext.js');
import AbilityChoiceSelection = require('../../server/game/AbilityChoiceSelection.js');
import ResolvedTargets = require('../../server/game/gamesteps/ResolvedTargets.js');
import AbilityUsage = require('../../server/game/abilityusage.js');
import EventRegistrar = require('../../server/game/eventregistrar.js');
import AbilityMessage = require('../../server/game/AbilityMessage.js');
import AbilityTargetMessages = require('../../server/game/AbilityTargetMessages.js');
import Messages = require('../../server/game/Messages/index.js');
import type { AbilityMessageOutputter } from '../../server/game/types/abilities.js';

const player = { name: 'Alice' };
const other = { name: 'Bob' };
function source(code = 'source') {
    return { code, booted: false, parent: { code: 'parent' } };
}
type Card = ReturnType<typeof source>;
type Game = { round: number };
type Costs = { boot: Card | Card[]; ghostrock: number };
type Targets = { target: Card; helper: Card };
type Context = AbilityContext<Game, typeof player, Card, { title: string }, Costs, Targets>;
function context(): Context {
    return new AbilityContext({ game: { round: 1 }, player, source: source(), ability: { title: 'Noon' } });
}
function selection<Name extends 'target' | 'helper'>(name: Name, choosingPlayer = player) {
    return new AbilityChoiceSelection({ name, choosingPlayer, eligibleChoices: [source('one'), source('two')], targetingType: 'choose' });
}
function output(log: unknown[][]): AbilityMessageOutputter {
    return {
        addMessage: (format, ...args) => {
            log.push([format, ...args]);
        },
        addAlert: (type, format, ...args) => {
            log.push([type, format, ...args]);
        }
    };
}

describe('typed ability data and messages', () => {
    it('accumulates cost history while retaining the last scalar/array cost value', () => {
        const current = context();
        const first = source('one');
        const rest = [source('two'), source('three')];
        current.addCost('boot', first);
        current.addCost('boot', rest);
        current.addCost('ghostrock', 0);
        expect(current.getCostValuesFor('boot')).toEqual([first, ...rest]);
        expect(current.costs.boot).toBe(rest);
        expect(current.getCostValuesFor('ghostrock')).toEqual([0]);
        expect(current.costs.ghostrock).toBe(0);
    });

    it('isolates contexts and returns an empty history without inserting a cost', () => {
        const first = context();
        const second = context();
        first.addCost('ghostrock', 2);
        second.getCostValuesFor('ghostrock').push(9);
        expect(second.getCostValuesFor('ghostrock')).toEqual([]);
        expect(second.costs.ghostrock).toBeUndefined();
        expect(first.getCostValuesFor('ghostrock')).toEqual([2]);
        expect(first.targets).not.toBe(second.targets);
        expect(first.resolutionStage).toBe('effect');
    });

    it('snapshots boot and parent state while preserving card identity', () => {
        const current = context();
        const card = source();
        const parent = card.parent;
        current.saveCostCardsInfo([card]);
        const snapshot = current.costs.savedCardsInfo![0];
        card.booted = true;
        card.parent = { code: 'new-parent' };
        expect(snapshot.card).toBe(card);
        expect(snapshot.booted).toBe(false);
        expect(snapshot.parent).toBe(parent);
        current.saveCostCardsInfo([]);
        expect(current.costs.savedCardsInfo).toEqual([]);
    });

    it('retains identity-based eligibility and rejects empty/cancelled choices', () => {
        const choice = selection('target');
        const card = choice.eligibleChoices[0];
        expect(choice.isEligible(card)).toBe(true);
        expect(choice.isEligible({ ...card })).toBe(false);
        choice.resolve([]);
        expect(choice.hasValue()).toBe(false);
        choice.resolve(card);
        expect(choice.hasValue()).toBe(true);
        choice.cancel();
        expect(choice.resolved).toBe(true);
        expect(choice.cancelled).toBe(true);
        expect(choice.value).toBeNull();
    });

    it('distinguishes game targets from selections and flattens multi-card choices', () => {
        const targets = new ResolvedTargets<Targets, typeof player>();
        const chosen = selection('target');
        const selected = selection('helper');
        const unresolved = selection('target');
        chosen.resolve(chosen.eligibleChoices);
        selected.targetingType = 'select';
        selected.resolve(selected.eligibleChoices[0]);
        unresolved.value = unresolved.eligibleChoices[0];
        targets.setSelections([chosen, selected, unresolved]);
        expect(targets.getTargets()).toEqual(chosen.eligibleChoices);
        expect(targets.getSelectedCards()).toEqual([...chosen.eligibleChoices, selected.eligibleChoices[0], unresolved.eligibleChoices[0]]);
        expect(targets.getSelectedCardsByName('helper')).toEqual([selected.eligibleChoices[0]]);
    });

    it('retains the last named value and default target while keeping all selections', () => {
        const targets = new ResolvedTargets<Targets, typeof player>();
        const first = selection('target');
        const last = selection('target');
        first.resolve(first.eligibleChoices[0]);
        last.resolve(last.eligibleChoices[1]);
        targets.setSelections([first, last]);
        expect(targets.getTarget('target')).toBeUndefined();
        targets.updateTargets();
        expect(targets.getTarget('target')).toBe(last.value);
        expect(targets.defaultTarget).toBe(last.value);
        expect(targets.getTargets()).toEqual([first.eligibleChoices[0], last.eligibleChoices[1]]);
        // The original JS access path remains available at runtime.
        expect(Reflect.get(targets, 'target')).toBe(last.value);
    });

    it('filters choosing players by identity and reuses their selection objects', () => {
        const targets = new ResolvedTargets<Targets, typeof player>();
        const first = selection('target');
        const second = selection('helper', other);
        first.resolve(first.eligibleChoices[0]);
        second.resolve(second.eligibleChoices[0]);
        targets.setSelections([first, second]);
        const subset = targets.getTargetsForPlayer(player);
        expect(subset.getSelections().map(selected => selected.name)).toEqual(['target']);
        expect(subset.getSelections()[0] === first).toBe(true);
        expect(subset.defaultTarget).toBe(first.value);
        expect(targets.getTargetsForPlayer({ ...player }).hasTargets()).toBe(false);
        first.cancel();
        expect(subset.getTargets()).toEqual([]);
    });

    it('preserves the previous named fields when the selection list is cleared', () => {
        const targets = new ResolvedTargets<Targets, typeof player>();
        const choice = selection('target');
        choice.resolve(choice.eligibleChoices[0]);
        targets.setSelections([choice]);
        targets.updateTargets();
        targets.setSelections(null);
        targets.updateTargets();
        expect(targets.hasTargets()).toBe(false);
        expect(targets.getTarget('target')).toBe(choice.value);
    });

    it('rejects target names that would replace state, methods, or the prototype', () => {
        for(const name of ['selections', 'defaultTarget', 'updateTargets', 'getTarget', '__proto__']) {
            const targets = new ResolvedTargets();
            const choice = new AbilityChoiceSelection({ name, choosingPlayer: player, eligibleChoices: [source()] });
            choice.resolve(choice.eligibleChoices[0]);
            targets.setSelections([choice]);
            expect(() => targets.updateTargets()).toThrowError(/Reserved target name/);
            expect(targets.selections).toEqual([choice]);
        }
    });

    it('resets repeatable shootout limits only at their selected boundary', () => {
        const emitter = new EventEmitter();
        const roundUsage = new AbilityUsage({ limit: 1, repeatable: true, isLimitForRound: true }, ['shootout']);
        const phaseUsage = new AbilityUsage({ limit: 1, repeatable: true }, ['resolution']);
        roundUsage.registerEvents(emitter);
        phaseUsage.registerEvents(emitter);
        roundUsage.increment();
        phaseUsage.increment();
        emitter.emit('onRoundEnded');
        expect(roundUsage.isUsed()).toBe(true);
        expect(phaseUsage.isUsed()).toBe(true);
        emitter.emit('onShootoutRoundFinished');
        expect(roundUsage.isUsed()).toBe(false);
        expect(phaseUsage.isUsed()).toBe(true);
        emitter.emit('onShootoutPhaseFinished');
        expect(phaseUsage.isUsed()).toBe(false);
        roundUsage.unregisterEvents(emitter);
        phaseUsage.unregisterEvents(emitter);
        expect(emitter.eventNames()).toEqual([]);
    });

    it('keeps non-repeatable shootout abilities limited until the game round ends', () => {
        const emitter = new EventEmitter();
        const usage = new AbilityUsage({}, ['shootout:join']);
        usage.registerEvents(emitter);
        usage.increment();
        emitter.emit('onShootoutPhaseFinished');
        expect(usage.isUsed()).toBe(true);
        emitter.emit('onRoundEnded');
        expect(usage.isUsed()).toBe(false);
        usage.unregisterEvents(emitter);
    });

    it('preserves bound context methods and removes only its own listeners', () => {
        const emitter = new EventEmitter();
        const receiver = { calls: [] as number[], changed(amount: number) {
            this.calls.push(amount);
        } };
        const registrar = new EventRegistrar(emitter, receiver);
        let unrelated = 0;
        emitter.on('changed', () => {
            unrelated++;
        });
        registrar.register(['changed', { other: 'changed' }]);
        emitter.emit('changed', 2);
        emitter.emit('other', 3);
        expect(receiver.calls).toEqual([2, 3]);
        expect(unrelated).toBe(1);
        registrar.unregisterAll();
        registrar.unregisterAll();
        emitter.emit('changed', 4);
        expect(receiver.calls).toEqual([2, 3]);
        expect(unrelated).toBe(2);
        expect(emitter.listenerCount('other')).toBe(0);
    });

    it('rejects a context method replaced with a non-function before registration', () => {
        const receiver = { changed() {} };
        const registrar = new EventRegistrar(new EventEmitter(), receiver);
        Reflect.set(receiver, 'changed', true);
        expect(() => registrar.register(['changed'])).toThrowError(/Cannot bind event handler/);
    });

    it('passes typed context and named arguments to real message callbacks', () => {
        const current = context();
        const target = selection('target');
        target.resolve(target.eligibleChoices[0]);
        current.currentTargetSelection = target;
        const log: unknown[][] = [];
        const message = AbilityMessage.create<Context>({
            format: '{player} uses {source} for {targetSelection.value}, paying {paid}',
            args: { paid: value => value.getCostValuesFor('ghostrock').reduce((sum, cost) => sum + cost, 0) }
        });
        current.addCost('ghostrock', 2);
        current.addCost('ghostrock', 1);
        message.output(output(log), current);
        expect(log).toEqual([['{0} uses {1} for {3}, paying {4}', player, current.source, undefined, target.value, 3]]);
    });

    it('keeps custom-function and empty-message adapters separate from the outputter', () => {
        const current = context();
        const log: unknown[][] = [];
        let received: Context | undefined;
        AbilityMessage.create<Context>(value => {
            received = value;
        }).output(output(log), current);
        for(const spec of [null, undefined, false, ''] as const) {
            AbilityMessage.create<Context>(spec).output(output(log), current);
        }
        expect(received).toBe(current);
        expect(log).toEqual([]);
    });

    it('retains targeting message defaults and secret-choice formats', () => {
        const current = context();
        const log: unknown[][] = [];
        const messages = new AbilityTargetMessages<Context>({ message: '{player} selects for {source}' });
        messages.outputSelected(output(log), current);
        messages.outputUnable(output(log), current);
        messages.outputNoneSelected(output(log), current);
        messages.outputSkipped(output(log), current);
        expect(log.length).toBe(1);
        expect(log[0]).toEqual(['{0} selects for {1}', player, current.source, undefined]);
        expect(Messages.eachPlayerSecretTargetingForCardType('dudes').selected).toBe('{targetSelection.choosingPlayer} chooses dudes for {source}');
    });
});
