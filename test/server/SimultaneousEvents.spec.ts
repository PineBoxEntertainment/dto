import {spyObject, type SpyMethods} from '../helpers/spies.js';
import type {EventNode} from '../../server/game/types/events.js';
interface Fixture { event: SimultaneousEvents; childEvent1: EventNode; childEvent2: EventNode; childEvent3: EventNode; emitter: SpyMethods<'emit'>; parentEventSpy: SpyMethods<'onChildCancelled'>; }
import SimultaneousEvents = require('../../server/game/SimultaneousEvents');
import Event = require('../../server/game/event');

describe('SimultaneousEvents', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.childEvent1 = new Event('event1', {});
        this.childEvent2 = new Event('event2', {});
        this.childEvent3 = new Event('event3', {});

        this.event = new SimultaneousEvents();
        this.event.addChildEvent(this.childEvent1);
        this.event.addChildEvent(this.childEvent2);
        this.event.addChildEvent(this.childEvent3);

        // Explicitly cancel one of the events to ensure it is excluded from
        // operations
        this.childEvent2.cancel();
    });

    describe('emitTo', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.emitter = spyObject('emitter', ['emit']);
            this.event.emitTo(this.emitter, 'suffix');
        });

        it('should call emitTo on all non-cancelled children', function(this: Fixture) {
            expect(this.emitter.emit).toHaveBeenCalledWith('event1:suffix', jasmine.any(Object));
            expect(this.emitter.emit).not.toHaveBeenCalledWith('event2:suffix', jasmine.any(Object));
            expect(this.emitter.emit).toHaveBeenCalledWith('event3:suffix', jasmine.any(Object));
        });
    });

    describe('executeHandler', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            spyOn(this.childEvent1, 'executeHandler');
            spyOn(this.childEvent2, 'executeHandler');
            spyOn(this.childEvent3, 'executeHandler');
            this.event.executeHandler();
        });

        it('should call executeHandler on all children', function(this: Fixture) {
            expect(this.childEvent1.executeHandler).toHaveBeenCalled();
            expect(this.childEvent2.executeHandler).not.toHaveBeenCalled();
            expect(this.childEvent3.executeHandler).toHaveBeenCalled();
        });
    });

    describe('cancel', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event.cancel();
        });

        it('should mark the event as cancelled', function(this: Fixture) {
            expect(this.event.cancelled).toBe(true);
        });

        it('should mark the child events as cancelled', function(this: Fixture) {
            expect(this.childEvent1.cancelled).toBe(true);
            expect(this.childEvent2.cancelled).toBe(true);
            expect(this.childEvent3.cancelled).toBe(true);
        });

        describe('when the event has a parent', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.parentEventSpy = spyObject('parentEvent', ['onChildCancelled']);
                this.event.parent = this.parentEventSpy;
                this.event.cancel();
            });

            it('should notify the parent', function(this: Fixture) {
                expect(this.parentEventSpy.onChildCancelled).toHaveBeenCalledWith(this.event);
            });
        });
    });

    describe('addChildEvent', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.childEvent1 = new Event('event1', { prop1: 'foo', prop2: 'bar' });
            this.event = new SimultaneousEvents();
            this.event.addChildEvent(this.childEvent1);
        });

        it('should add the child to the list of children', function(this: Fixture) {
            expect(this.event.childEvents).toContain(this.childEvent1);
        });

        it('should set the containing event without an atomic cancellation parent', function(this: Fixture) {
            expect(this.childEvent1.parentEvent).toBe(this.event);
            expect(this.childEvent1.parent).toBeUndefined();
        });

        it('should keep payload properties on the child rather than copying them onto the group', function(this: Fixture) {
            expect(Reflect.get(this.childEvent1, 'prop1')).toBe('foo');
            expect(Reflect.get(this.childEvent1, 'prop2')).toBe('bar');
            expect(Reflect.get(this.event, 'prop1')).toBeUndefined();
            expect(Reflect.get(this.event, 'prop2')).toBeUndefined();
        });
    });

    describe('when a child is cancelled', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.parentEventSpy = spyObject('parentEvent', ['onChildCancelled']);
            this.event.parent = this.parentEventSpy;
            this.childEvent1.cancel();
        });

        it('should keep other children active without cancelling the group or notifying its parent', function(this: Fixture) {
            expect(this.childEvent1.cancelled).toBe(true);
            expect(this.childEvent3.cancelled).toBe(false);
            expect(this.event.cancelled).toBe(false);
            expect(this.parentEventSpy.onChildCancelled).not.toHaveBeenCalled();
        });

        it('should retain child identities while excluding cancelled children from active operations', function(this: Fixture) {
            expect(this.event.childEvents).toEqual([this.childEvent1, this.childEvent2, this.childEvent3]);
            expect(this.event.activeChildEvents).toEqual([this.childEvent3]);
            expect(this.event.getPrimaryEvent()).toBe(this.childEvent3);
            expect(this.event.getConcurrentEvents()).toEqual([this.childEvent3]);
        });
    });

    describe('getConcurrentEvents', function(this: Fixture) {
        it('should return an array with the concurrent events of the children', function(this: Fixture) {
            expect(this.event.getConcurrentEvents()).toEqual([this.childEvent1, this.childEvent3]);
        });
    });

    describe('resolved', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.childEvent1 = new Event('event1', {});
            this.childEvent2 = new Event('event2', {});
            this.childEvent3 = new Event('event3', {});

            this.event = new SimultaneousEvents();
            this.event.addChildEvent(this.childEvent1);
            this.event.addChildEvent(this.childEvent2);
            this.event.addChildEvent(this.childEvent3);
        });

        describe('when all child events are resolved', function(this: Fixture) {
            it('returns true', function(this: Fixture) {
                expect(this.event.resolved).toBe(true);
            });
        });

        describe('when any child event is not resolved', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.childEvent2.cancel();
            });

            it('returns false', function(this: Fixture) {
                expect(this.event.resolved).toBe(false);
            });
        });
    });
});
