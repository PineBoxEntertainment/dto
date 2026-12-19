import {spyObject} from '../helpers/spies.js';
import Counted = require('../../server/game/PropertyTypes/ReferenceCountedSetProperty');
import Conditional = require('../../server/game/PropertyTypes/ReferenceConditionalSetProperty');
import Keywords = require('../../server/game/PropertyTypes/KeywordsProperty');
import MinMax = require('../../server/game/PropertyTypes/MinMaxProperty');
import Restriction = require('../../server/game/cannotrestriction');
import BaseReducer = require('../../server/game/basecostreducer');
import SingleReducer = require('../../server/game/singlecostreducer');

describe('Property state and reducer compatibility', function() {
    it('counts case-insensitive references, including removals below zero', function() {
        const value = new Counted();
        value.remove('STUD');
        value.add('stud');
        expect(value.contains('Stud')).toBe(false);
        value.add('STUD');
        const copy = value.clone();
        value.remove('stud');
        expect(copy.getValues()).toEqual(['stud']);
        expect(value.size()).toBe(0);
    });

    it('uses the latest condition and removes every reference from its source', function() {
        const value = new Conditional<{enabled?: boolean}>();
        const first = {uuid: 'first'};
        const second = {uuid: 'second'};
        value.add('STUD', first, context => context.enabled);
        value.add('stud', second, () => false);
        value.add('stud', second, () => false);
        expect(value.contains('Stud', {enabled: true})).toBe(false);
        value.remove('stud', second);
        expect(value.contains('stud', {enabled: true})).toBe(true);
        value.remove('stud', first);
        expect(value.getReferenceArray('stud')).toEqual([]);
    });

    it('retains the existing shallow conditional clone and size coercion', function() {
        const value = new Conditional<{enabled?: boolean}>();
        value.add('stud', null);
        const copy = value.clone();
        value.add('stud', {uuid: 'other'}, () => false);
        expect(copy.contains('stud', {})).toBe(false);
        expect(value.size()).toBe(0);
    });

    it('parses only the keyword line and clamps modified skill ratings', function() {
        const value = new Keywords('Blessed 2 * Huckster 1\nShaman 4');
        value.modifySkillRating('blessed', -3);
        expect(value.getSkillRating('blessed')).toBe(0);
        expect(value.getSkillRating('blessed', true)).toBe(2);
        expect(value.getSkillRating('shaman')).toBeUndefined();
        expect(value.hasPrintedKeyword('blessed')).toBe(true);
    });

    it('retains shared keyword modifier records but independent keyword counts in clones', function() {
        const value = new Keywords('Blessed 2');
        const copy = value.clone();
        value.modifySkillRating('blessed', 1);
        value.removeKeyword('blessed');
        expect(copy.contains('blessed')).toBe(true);
        expect(copy.getSkillRating('blessed')).toBe(2);
    });

    it('combines independent minimum and maximum constraints and removes one duplicate', function() {
        const value = new MinMax({defaultMin: 0, defaultMax: 10});
        value.setMin(2);
        value.setMin(2);
        value.setMin(4);
        value.setMax(8);
        value.setMax(6);
        value.removeMin(4);
        value.removeMin(2);
        value.removeMax(6);
        expect(value.getMin()).toBe(2);
        expect(value.getMax()).toBe(8);
    });

    it('matches restriction type, play type, controller and condition together', function() {
        const player = {};
        const context = {player, enabled: true, ability: {playTypePlayed: () => 'noon' as const}};
        const value = new Restriction<typeof context>('boot', 'noon', 'opponent', value => value.enabled);
        expect(value.isMatch('boot', context, {})).toBe(true);
        expect(value.isMatch('boot', context, player)).toBe(false);
        expect(value.isMatch('move', context, {})).toBe(false);
        expect(Restriction.forAnyPlayType('boot').isMatch('boot', {player}, player)).toBe(true);
    });

    it('applies functional reductions, increases and the existing zero-minimum behavior', function() {
        const value = new BaseReducer<{cost: number}, unknown, object>({}, {}, {amount: card => card.cost + 1, minimum: 2});
        expect(value.getAmount({cost: 5})).toBe(3);
        value.minimum = 0;
        expect(value.getAmount({cost: 5})).toBe(6);
        value.isIncrease = true;
        expect(value.getAmount({cost: 5})).toBe(-6);
        value.amount = () => NaN;
        expect(value.getAmount({cost: 5})).toBe(0);
    });

    it('removes and restores one-shot reducers by identity and preserves their zero-amount default', function() {
        const player = spyObject('player', ['addCostReducer', 'removeCostReducer']);
        const card = {cost: 4};
        const value = new SingleReducer({}, player, {}, {card, amount: 0});
        expect(value.amount).toBe(1);
        expect(value.canReduce('play', card)).toBe(true);
        expect(value.canReduce('play', {cost: 4})).toBe(false);
        value.markUsed();
        expect(player.removeCostReducer).toHaveBeenCalledWith(value);
        expect(value.isExpired()).toBe(true);
        value.markUnused();
        expect(player.addCostReducer).toHaveBeenCalledWith(value);
        expect(value.isExpired()).toBe(false);
    });
});
