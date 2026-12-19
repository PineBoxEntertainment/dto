import {spyObject, type SpyMethods} from '../helpers/spies.js';
interface Fixture { usage: AbilityUsage; eventEmitter: EventEmitter; eventEmitterSpy: SpyMethods<'on' | 'removeListener'>; }
import EventEmitter = require('events');

import AbilityUsage = require('../../server/game/abilityusage.js');

// TODO M2 add repeatable and shootout plays

describe('AbilityUsage', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.eventEmitterSpy = spyObject('event emitter', ['on', 'removeListener']);
        this.usage = new AbilityUsage({});
    });

    describe('increment()', function(this: Fixture) {
        it('should increase the use count', function(this: Fixture) {
            this.usage = new AbilityUsage({});
            this.usage.increment();
            expect(this.usage.useCount).toBe(1);
        });
    });

    describe('isUsed', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.usage = new AbilityUsage({});
        });

        describe('when below the limit', function(this: Fixture) {
            it('should return false', function(this: Fixture) {
                expect(this.usage.isUsed()).toBe(false);
            });
        });

        describe('when at the limit', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.usage.increment();
            });

            it('should return false', function(this: Fixture) {
                expect(this.usage.isUsed()).toBe(true);
            });
        });
    });

    describe('registerEvents()', function(this: Fixture) {
        it('should register the event', function(this: Fixture) {
            this.usage.registerEvents(this.eventEmitterSpy);
            expect(this.eventEmitterSpy.on).toHaveBeenCalledWith('onRoundEnded', jasmine.any(Function));
        });
    });

    describe('unregisterEvents()', function(this: Fixture) {
        it('should remove the event', function(this: Fixture) {
            this.usage.unregisterEvents(this.eventEmitterSpy);
            expect(this.eventEmitterSpy.removeListener).toHaveBeenCalledWith('onRoundEnded', jasmine.any(Function));
        });

        it('should reset the count to 0', function(this: Fixture) {
            this.usage.increment();
            this.usage.unregisterEvents(this.eventEmitterSpy);
            expect(this.usage.useCount).toBe(0);
        });
    });

    describe('resetting the use count', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.eventEmitter = new EventEmitter();

            this.usage.registerEvents(this.eventEmitter);
            this.usage.increment();
        });

        afterEach(function(this: Fixture) {
            this.usage.unregisterEvents(this.eventEmitter);
        });

        it('should set the use count to 0', function(this: Fixture) {
            this.eventEmitter.emit('onRoundEnded');
            expect(this.usage.useCount).toBe(0);
        });
    });
});
