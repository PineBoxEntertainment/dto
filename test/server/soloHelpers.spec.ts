import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyMethods} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import Automaton = require('../../server/game/Solo/automaton.js');
import DudeCard = require('../../server/game/dudecard.js');

import CardAction = require('../../server/game/cardaction.js');
import Locations = require('../../server/game/gamelocation.js');
import DeedCard = require('../../server/game/deedcard.js');
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {PlayTarget} from '../../server/game/types/standardPlay.js';
import type {CasualtyResolution} from '../../server/game/types/solo.js';
import {shootout} from '../helpers/shootout.js';
import PrioritiesModule = require('../../server/game/Solo/priorities.js');
const {Priorities, booleanCondition} = PrioritiesModule;
import BaseArchetype = require('../../server/game/Solo/Archetypes/BaseArchetype.js');

describe('Solo helper compatibility', function() {
    it('compares truthiness and keeps the original stud ordering', function() {
        expect(booleanCondition(null, undefined)).toBe(0);
        expect(booleanCondition(3, true)).toBe(0);
        expect(booleanCondition(1, false)).toBe(-1);
        const low = new DudeCard(playerFixture(), {type_code: 'dude', bullets: 1});
        const high = new DudeCard(low.controller, {type_code: 'dude', bullets: 3});
        low.isStud = () => true; high.isStud = () => true;
        expect(Priorities.highestStud()(low, high)).toBe(-2);
        expect(Priorities.highestStud(dude => Number(dude.bullets) > 1)(low, high)).toBe(1);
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
        const first = cardFixture(playerFixture(), {cost: 2});
        const second = cardFixture(first.controller, {cost: 5});
        const condition = cardFixture(first.controller, {cost: 4}); condition.hasKeyword = () => true;
        const goods = cardFixture(first.controller, {cost: 0}); goods.hasKeyword = () => false;
        first.attachments = [condition]; second.attachments = [goods];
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
        const game = gameFixture(); const player = new Automaton(game, {username: 'Solo', settings: {}});
        const archetype = new BaseArchetype(game, player);
        const cards = [cardFixture(player), cardFixture(playerFixture(game, 'other'), {type_code: 'goods'})];
        const context = {mark: cardFixture(player)};
        const tables = {orderByTargetPriorities: jasmine.createSpy('order').and.returnValue(cards)};
        const order = archetype.targetPriorities('chooseLeader', cards, tables, context);
        expect(defined(order)()).toBe(cards);
        expect(tables.orderByTargetPriorities).toHaveBeenCalledWith(cards, 'any', 'any', 'chooseLeader', context);
    });

    it('retains base reflex results and slices discards without mutating the hand', function() {
        const game = gameFixture(); const player = new Automaton(game, {username: 'Solo', settings: {}});
        player.hand = [cardFixture(player), cardFixture(player)];
        const archetype = new BaseArchetype(game, player);
        expect(archetype.programmedReflex('discardFromHand')(1)).toEqual([player.hand[0]]);
        expect(player.hand.length).toBe(2);
        expect(archetype.programmedReflex('sendHome', {isFlee: true})([])).toEqual([]);
        expect(archetype.programmedReflex('sendHome')()).toBe(true);
        expect(archetype.programmedReflex('joinPosse')(shootout(game, new DudeCard(player, {type_code: 'dude'})))).toBeUndefined();
        expect(Reflect.apply(archetype.programmedReflex, archetype, ['unknown'])).toBeUndefined();
    });

    it('keeps casualty collections unchanged when a choice cannot cover the required capacity', function() {
        const card = cardFixture(); card.coversCasualties = type => type === 'discard' ? 1 : 3;
        const context = {currentCasualtiesNum: 2, maxPossibleCasualties: 3, availableVictims: [card]};
        const resolutions: CasualtyResolution[] = [];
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
        const game = gameFixture(), player = playerFixture(game);
        const dude = spyMethods(new DudeCard(player, {type_code: 'dude'}), ['hasEnabledCardAbility']);
        dude.hasEnabledCardAbility.and.returnValue(true);
        const condition = jasmine.createSpy('condition').and.returnValue(true);
        const action = new CardAction<PlayTarget, Player, Game, string, DrawCard>(game, dude,
            {playType: 'shootout:join', ifCondition: condition, handler: () => true});
        dude.abilities.actions = [action]; action.actionContext = {card: dude};
        expect(BaseArchetype.hasEnabledAbilityOfType(player, dude, 'shootout:join')).toBe(false);
        expect(action.ifCondition).toHaveBeenCalledWith({game: dude.game, player});
        expect(dude.hasEnabledCardAbility).toHaveBeenCalledWith(player, {}, action);
    });

    it('enumerates unbooted moves without filtering the legacy canMove flag', function() {
        const game = gameFixture(), player = playerFixture(game);
        const dude = spyMethods(new DudeCard(player, {type_code: 'dude'}), ['requirementsToMove']);
        const deed = new DeedCard(player, {type_code: 'deed'});
        const origin = game.townsquare;
        const destination = new Locations.GameLocation<DudeCard, Game, DeedCard>(game, deed, null, null);
        dude.getGameLocation = () => origin; deed.getGameLocation = () => destination;
        dude.requirementsToMove.and.returnValue({needToBoot: false, canMove: false});
        expect(BaseArchetype.getMovesWithoutBoot([dude], [deed])).toEqual([{dudeToMove: dude, destination: deed}]);
        expect(dude.requirementsToMove).toHaveBeenCalledWith(origin, destination, {needToBoot: null});
    });
});
