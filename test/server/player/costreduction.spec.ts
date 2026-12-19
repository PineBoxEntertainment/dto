import {spiedCard, spiedGame} from '../../helpers/fixtures.js';
import {spyObject, type SpyMethods, type WithSpies} from '../../helpers/spies.js';

import type Game=require('../../../server/game/game.js');
import type DrawCard=require('../../../server/game/drawcard.js');

interface Fixture {
    player: Player;
    gameSpy: WithSpies<Game, 'drop'>;
    reducerSpy: SpyMethods<'canReduce' | 'getAmount' | 'markUsed' | 'isExpired' | 'unregisterEvents' | 'registerEvents' | 'markUnused'>;
    reducer2Spy: SpyMethods<'canReduce' | 'getAmount' | 'markUsed' | 'isExpired' | 'unregisterEvents' | 'registerEvents' | 'markUnused'>;
    cardSpy: WithSpies<DrawCard, 'getCost' | 'getMinCost'>;
}
import Player=require('../../../server/game/player.js');

// Doomtown Shoppin/play reducers use the same printed GR cost.
describe('Player', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['drop']);

        this.player = new Player('1', { username: 'Test 1', settings: {} }, true, this.gameSpy);

        this.reducerSpy = spyObject('reducer', ['canReduce', 'getAmount', 'markUsed', 'isExpired', 'unregisterEvents', 'registerEvents', 'markUnused']);
        this.reducerSpy.getAmount.and.returnValue(1);
        this.reducer2Spy = spyObject('reducer2', ['canReduce', 'getAmount', 'markUsed', 'isExpired', 'unregisterEvents', 'registerEvents', 'markUnused']);
        this.cardSpy = spiedCard(['getCost', 'getMinCost']);
    });

    describe('getReducedCost()', function(this: Fixture) {
        describe('when doing Shoppin', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.getCost.and.returnValue(4);
                this.cardSpy.getMinCost.and.returnValue(0);
            });

            describe('and there are no reducers', function(this: Fixture) {
                it('should return the printed cost of the card', function(this: Fixture) {
                    expect(this.player.getReducedCost('shoppin', this.cardSpy)).toBe(4);
                });
            });

            describe('when there are reducers but they cannot reduce the card', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.reducerSpy.canReduce.and.returnValue(false);
                    this.player.addCostReducer(this.reducerSpy);
                });

                it('should return the printed cost of the card', function(this: Fixture) {
                    expect(this.player.getReducedCost('shoppin', this.cardSpy)).toBe(4);
                });
            });

            describe('when there are eligible reducers', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.reducerSpy.canReduce.and.returnValue(true);
                    this.player.addCostReducer(this.reducerSpy);
                });

                it('should calculate the reduction amount using the card', function(this: Fixture) {
                    this.player.getReducedCost('shoppin', this.cardSpy);
                    expect(this.reducerSpy.getAmount).toHaveBeenCalledWith(this.cardSpy);
                });

                it('should return the reduced cost of the card', function(this: Fixture) {
                    expect(this.player.getReducedCost('shoppin', this.cardSpy)).toBe(3);
                });
            });
        });

        describe('when playing', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.getCost.and.returnValue(4);
                this.cardSpy.getMinCost.and.returnValue(0);
            });

            describe('and there are no reducers', function(this: Fixture) {
                it('should return the printed cost of the card', function(this: Fixture) {
                    expect(this.player.getReducedCost('play', this.cardSpy)).toBe(4);
                });
            });

            describe('when there are reducers but they cannot reduce the card', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.reducerSpy.canReduce.and.returnValue(false);
                    this.player.addCostReducer(this.reducerSpy);
                });

                it('should return the printed cost of the card', function(this: Fixture) {
                    expect(this.player.getReducedCost('play', this.cardSpy)).toBe(4);
                });
            });

            describe('when there are eligible reducers', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.reducerSpy.canReduce.and.returnValue(true);
                    this.player.addCostReducer(this.reducerSpy);
                });

                it('should return the reduced cost of the card', function(this: Fixture) {
                    expect(this.player.getReducedCost('play', this.cardSpy)).toBe(3);
                });
            });
        });
    });

    describe('markUsedReducers()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player.addCostReducer(this.reducerSpy);
            this.player.addCostReducer(this.reducer2Spy);
            this.reducerSpy.canReduce.and.returnValue(true);
            this.player.markUsedReducers('shoppin', this.cardSpy);
        });

        it('should check that the reducers are eligible', function(this: Fixture) {
            expect(this.reducerSpy.canReduce).toHaveBeenCalledWith('shoppin', this.cardSpy, undefined);
            expect(this.reducer2Spy.canReduce).toHaveBeenCalledWith('shoppin', this.cardSpy, undefined);
        });

        it('should mark the eligible reducers as used', function(this: Fixture) {
            expect(this.reducerSpy.markUsed).toHaveBeenCalled();
            expect(this.reducer2Spy.markUsed).not.toHaveBeenCalled();
        });

        describe('when marking the reducer as used causes it to expire', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.reducerSpy.markUsed.and.callFake(() => {
                    this.reducerSpy.isExpired.and.returnValue(true);
                });
                this.player.markUsedReducers('shoppin', this.cardSpy);
            });

            it('should remove the expired reducer from the list', function(this: Fixture) {
                expect(this.player.costReducers).toEqual([this.reducer2Spy]);
            });

            it('should unregister events for the expired reducer', function(this: Fixture) {
                expect(this.reducerSpy.unregisterEvents).toHaveBeenCalled();
                expect(this.reducer2Spy.unregisterEvents).not.toHaveBeenCalled();
            });
        });
    });
});
