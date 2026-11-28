const {Priorities, booleanCondition} = require('../../server/game/Solo/priorities.js');
const BaseArchetype = require('../../server/game/Solo/Archetypes/BaseArchetype.js');

describe('Solo helper compatibility', function() {
    it('compares truthiness and keeps the original stud ordering', function() {
        expect(booleanCondition(null, undefined)).toBe(0);
        expect(booleanCondition(3, true)).toBe(0);
        expect(booleanCondition(1, false)).toBe(-1);
        const low = {isStud: () => true, bullets: 1};
        const high = {isStud: () => true, bullets: 3};
        expect(Priorities.highestStud()(low, high)).toBe(-2);
        expect(Priorities.highestStud(dude => dude.bullets > 1)(low, high)).toBe(1);
    });

    it('mutates the sorted collection, preserves stable ties, and falls through a NaN priority', function() {
        const cards = [{name: 'first', rank: 2}, {name: 'second', rank: 1}, {name: 'third', rank: 1}];
        const sorted = BaseArchetype.sortByPriority(cards, [() => NaN, (a, b) => a.rank - b.rank]);
        expect(sorted).toBe(cards);
        expect(cards.map(card => card.name)).toEqual(['second', 'third', 'first']);
        expect(BaseArchetype.highestPriority([], [])).toBeUndefined();
        expect(BaseArchetype.highestPriority(null, [])).toBeUndefined();
    });

    it('counts condition attachment costs but excludes them from attachment count priorities', function() {
        const first = {cost: 2, attachments: [{cost: 4, hasKeyword: () => true}]};
        const second = {cost: 5, attachments: [{cost: 0, hasKeyword: () => false}]};
        expect(Priorities.lowestCombinedCost()(first, second)).toBe(1);
        expect(Priorities.mostAttachments()(first, second)).toBe(1);
        first.cost = 'X';
        expect(Priorities.lowestCombinedCost()(first, second)).toBe(-1);
        first.cost = '-';
        expect(Number.isNaN(Priorities.lowestCombinedCost()(first, second))).toBe(true);
        first.cost = null;
        expect(Priorities.lowestCombinedCost()(first, second)).toBe(-1);
    });

    it('passes mixed target classifications and the leader context without copying targets', function() {
        const player = {};
        const archetype = new BaseArchetype({}, player);
        const cards = [{getType: () => 'dude', controller: player}, {getType: () => 'goods', controller: {}}];
        const context = {mark: {}};
        const tables = {orderByTargetPriorities: jasmine.createSpy('order').and.returnValue(cards)};
        const order = archetype.targetPriorities('chooseLeader', cards, tables, context);
        expect(order()).toBe(cards);
        expect(tables.orderByTargetPriorities).toHaveBeenCalledWith(cards, 'any', 'any', 'chooseLeader', context);
    });

    it('retains base reflex results and slices discards without mutating the hand', function() {
        const player = {hand: [{uuid: 'a'}, {uuid: 'b'}]};
        const archetype = new BaseArchetype({}, player);
        expect(archetype.programmedReflex('discardFromHand')(1)).toEqual([player.hand[0]]);
        expect(player.hand.length).toBe(2);
        expect(archetype.programmedReflex('sendHome', {isFlee: true})([])).toEqual([]);
        expect(archetype.programmedReflex('sendHome')()).toBe(true);
        expect(archetype.programmedReflex('joinPosse')({})).toBeUndefined();
        expect(archetype.programmedReflex('unknown')).toBeUndefined();
    });

    it('keeps casualty collections unchanged when a choice cannot cover the required capacity', function() {
        const card = {coversCasualties: type => type === 'discard' ? 1 : 3};
        const context = {currentCasualtiesNum: 2, maxPossibleCasualties: 3, availableVictims: [card]};
        const resolutions = [];
        expect(BaseArchetype.handleCasualty('discard', card, resolutions, context)).toBe(resolutions);
        expect(resolutions).toEqual([]);
        expect(context.currentCasualtiesNum).toBe(2);
        context.currentCasualtiesNum = 3;
        BaseArchetype.handleCasualty('ace', card, resolutions, context);
        expect(resolutions).toEqual([{card, type: 'ace', covered: 3}]);
        expect(context.currentCasualtiesNum).toBe(0);
        expect(context.maxPossibleCasualties).toBe(3);
        expect(context.availableVictims).toEqual([]);
    });

    it('retains the legacy missing ability-search return and partial condition context', function() {
        const player = {};
        const action = {playType: ['shootout:join'], ifCondition: jasmine.createSpy('condition').and.returnValue(true)};
        const dude = {game: {}, attachments: [], abilities: {actions: [action]},
            hasEnabledCardAbility: jasmine.createSpy('enabled').and.returnValue(true)};
        action.actionContext = {card: dude};
        expect(BaseArchetype.hasEnabledAbilityOfType(player, dude, 'shootout:join')).toBe(false);
        expect(action.ifCondition).toHaveBeenCalledWith({game: dude.game, player});
        expect(dude.hasEnabledCardAbility).toHaveBeenCalledWith(player, {}, action);
    });

    it('enumerates unbooted moves without filtering the legacy canMove flag', function() {
        const origin = {};
        const destination = {};
        const dude = {getGameLocation: () => origin,
            requirementsToMove: jasmine.createSpy('requirements').and.returnValue({needToBoot: false, canMove: false})};
        const deed = {getGameLocation: () => destination};
        expect(BaseArchetype.getMovesWithoutBoot([dude], [deed])).toEqual([{dudeToMove: dude, destination: deed}]);
        expect(dude.requirementsToMove).toHaveBeenCalledWith(origin, destination, {needToBoot: null});
    });
});
