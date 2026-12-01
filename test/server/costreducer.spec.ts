import AbilityUsage = require('../../server/game/abilityusage.js');
import {spyObject, spyMethods, type SpyMethods, type WithSpies} from '../helpers/spies.js';
import type {ReducerProperties, ReducerCard} from '../../server/game/types/reducers.js';
interface Fixture {
    gameSpy: SpyMethods<'on' | 'removeListener'>;
    source: object;
    card: ReducerCard;
    usageSpy: WithSpies<AbilityUsage, 'increment' | 'isUsed' | 'isRepeatable' | 'registerEvents' | 'unregisterEvents'>;
    properties: ReducerProperties<ReducerCard, unknown> & {match: jasmine.Spy
    };
    reducer: CostReducer;
}
import PlayingTypes = require('../../server/game/Constants/PlayingTypes.js');
import CostReducer = require('../../server/game/costreducer.js');

describe('CostReducer', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spyObject('game', ['on', 'removeListener']);
        this.source = {};
        this.usageSpy = spyMethods(new AbilityUsage({}), ['increment', 'isUsed', 'isRepeatable', 'registerEvents', 'unregisterEvents']);
        this.properties = {
            match: jasmine.createSpy('match')
        };
    });

    describe('constructor', function(this: Fixture) {
        describe('defaults', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.reducer = new CostReducer(this.gameSpy, this.source, this.properties);
            });

            it('should default the amount to 1', function(this: Fixture) {
                expect(this.reducer.amount).toBe(1);
            });

            it('should default to no users', function(this: Fixture) {
                expect(this.reducer.uses).toBe(0);
            });
        });

        describe('when playingTypes is not an array', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.properties.playingTypes = PlayingTypes.Shoppin;
                this.reducer = new CostReducer(this.gameSpy, this.source, this.properties);
            });

            it('should wrap it in an array', function(this: Fixture) {
                expect(this.reducer.playingTypes).toEqual([PlayingTypes.Shoppin]);
            });
        });
    });

    describe('canReduce()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.card = {cost: 1};
            this.properties.match.and.returnValue(true);
            this.properties.playingTypes = ['shoppin', 'play'];
            this.usageSpy.isUsed.and.returnValue(false);
            this.reducer = new CostReducer(this.gameSpy, this.source, this.properties);
            this.reducer.usage = this.usageSpy;
        });

        describe('when not used, with correct play type, and the card matches', function(this: Fixture) {
            it('should return true', function(this: Fixture) {
                expect(this.reducer.canReduce('shoppin', this.card)).toBe(true);
            });
        });

        describe('when used', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.usageSpy.isUsed.and.returnValue(true);
            });

            it('should return false', function(this: Fixture) {
                expect(this.reducer.canReduce('shoppin', this.card)).toBe(false);
            });
        });

        describe('when the play type does not match', function(this: Fixture) {
            it('should return false', function(this: Fixture) {
                expect(this.reducer.canReduce('ability', this.card)).toBe(false);
            });
        });

        describe('when the card fails the match function', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.properties.match.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.reducer.canReduce('shoppin', this.card)).toBe(false);
            });
        });
    });

    describe('markUsed()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.reducer = new CostReducer(this.gameSpy, this.source, this.properties);
        });

        describe('when there is no usage', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                Reflect.set(this.reducer, 'usage', null);
            });

            it('should not crash', function(this: Fixture) {
                expect(() => this.reducer.markUsed()).not.toThrow();
            });
        });

        describe('when there is a usage', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.reducer.usage = this.usageSpy;
            });

            it('should increment the usage', function(this: Fixture) {
                this.reducer.markUsed();
                expect(this.usageSpy.increment).toHaveBeenCalled();
            });
        });
    });

    describe('isExpired()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.reducer = new CostReducer(this.gameSpy, this.source, this.properties);
        });

        describe('when there is no usage', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                Reflect.set(this.reducer, 'usage', null);
            });

            it('should return false', function(this: Fixture) {
                expect(this.reducer.isExpired()).toBe(false);
            });
        });

        describe('when there is a usage', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.reducer.usage = this.usageSpy;
            });

            describe('and the usage is not repeatable', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.usageSpy.isRepeatable.and.returnValue(false);
                });

                it('should return false when not used', function(this: Fixture) {
                    this.usageSpy.isUsed.and.returnValue(false);
                    expect(this.reducer.isExpired()).toBe(false);
                });

                it('should return true when used', function(this: Fixture) {
                    this.usageSpy.isUsed.and.returnValue(true);
                    expect(this.reducer.isExpired()).toBe(true);
                });
            });

            describe('and the usage is repeatable', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.usageSpy.isRepeatable.and.returnValue(true);
                });

                it('should return false when not used', function(this: Fixture) {
                    this.usageSpy.isUsed.and.returnValue(false);
                    expect(this.reducer.isExpired()).toBe(false);
                });

                it('should return false even when used', function(this: Fixture) {
                    this.usageSpy.isUsed.and.returnValue(true);
                    expect(this.reducer.isExpired()).toBe(false);
                });
            });
        });
    });

    describe('unregisterEvents()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.reducer = new CostReducer(this.gameSpy, this.source, this.properties);
        });

        describe('when there is no usage', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                Reflect.set(this.reducer, 'usage', null);
            });

            it('should not crash', function(this: Fixture) {
                expect(() => this.reducer.unregisterEvents()).not.toThrow();
            });
        });

        describe('when there is a usage', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.reducer.usage = this.usageSpy;
            });

            it('should unregister events on the usage', function(this: Fixture) {
                this.reducer.unregisterEvents();
                expect(this.usageSpy.unregisterEvents).toHaveBeenCalledWith(this.gameSpy);
            });
        });
    });
});
