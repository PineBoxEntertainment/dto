import {spyObject, type SpyMethods} from '../helpers/spies.js';
import {eventSpy} from '../helpers/eventSpy.js';
interface Fixture { event: AtomicEvent; childEventSpy1: ReturnType<typeof eventSpy>; childEventSpy2: ReturnType<typeof eventSpy>; emitter: {emitter: number; emit: jasmine.Spy}; parentEventSpy: SpyMethods<'onChildCancelled'>; concurrent1: ReturnType<typeof eventSpy>; concurrent2: ReturnType<typeof eventSpy>; }
import AtomicEvent = require('../../server/game/AtomicEvent.js');

describe('AtomicEvent', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.childEventSpy1 = eventSpy('childEvent1');
        this.childEventSpy2 = eventSpy('childEvent2');
        this.event = new AtomicEvent();
        this.event.addChildEvent(this.childEventSpy1);
        this.event.addChildEvent(this.childEventSpy2);
    });

    describe('emitTo', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.emitter = { emitter: 1, emit: jasmine.createSpy('emit') };
            this.event.emitTo(this.emitter, 'suffix');
        });

        it('should call emitTo on all children', function(this: Fixture) {
            expect(this.childEventSpy1.emitTo).toHaveBeenCalledWith(this.emitter, 'suffix');
            expect(this.childEventSpy2.emitTo).toHaveBeenCalledWith(this.emitter, 'suffix');
        });
    });

    describe('executeHandler', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event.executeHandler();
        });

        it('should call executeHandler on all children', function(this: Fixture) {
            expect(this.childEventSpy1.executeHandler).toHaveBeenCalled();
            expect(this.childEventSpy2.executeHandler).toHaveBeenCalled();
        });
    });

    describe('cancel', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event.cancel();
        });

        it('should mark the event as cancelled', function(this: Fixture) {
            expect(this.event.cancelled).toBe(true);
        });

        it('should cancel the child events', function(this: Fixture) {
            expect(this.childEventSpy1.cancel).toHaveBeenCalled();
            expect(this.childEventSpy2.cancel).toHaveBeenCalled();
        });

        it('should disassociate the child events', function(this: Fixture) {
            expect(this.childEventSpy1.parent).toBe(null);
            expect(this.childEventSpy2.parent).toBe(null);
        });

        it('should clear the list of child events', function(this: Fixture) {
            expect(this.event.childEvents).toEqual([]);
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
            this.childEventSpy1.params = { prop1: 'foo', prop2: 'bar' };
            this.event = new AtomicEvent();
            this.event.addChildEvent(this.childEventSpy1);
        });

        it('should add the child to the list of children', function(this: Fixture) {
            expect(this.event.childEvents).toContain(this.childEventSpy1);
        });

        it('should set the parent for the child', function(this: Fixture) {
            expect(this.childEventSpy1.parent).toBe(this.event);
        });

        it('should extend any properties of the child onto the event', function(this: Fixture) {
            expect(Reflect.get(this.event, 'prop1')).toBe('foo');
            expect(Reflect.get(this.event, 'prop2')).toBe('bar');
        });
    });

    describe('onChildCancelled', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event.onChildCancelled(this.childEventSpy1);
        });

        it('should cancel all other children', function(this: Fixture) {
            expect(this.childEventSpy2.cancel).toHaveBeenCalled();
        });

        it('should remove all child events', function(this: Fixture) {
            expect(this.event.childEvents).toEqual([]);
        });
    });

    describe('getConcurrentEvents', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.concurrent1 = eventSpy('concurrent1');
            this.concurrent2 = eventSpy('concurrent2');
            this.childEventSpy1.getConcurrentEvents.and.returnValue([this.concurrent1]);
            this.childEventSpy2.getConcurrentEvents.and.returnValue([this.concurrent2]);
        });

        it('should return an array with the concurrent events of the children', function(this: Fixture) {
            expect(this.event.getConcurrentEvents()).toEqual([this.concurrent1, this.concurrent2]);
        });
    });

    describe('resolved', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.childEventSpy1.resolved = true;
            this.childEventSpy2.resolved = true;
        });

        describe('when the event has been cancelled', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.cancel();
            });

            it('returns false', function(this: Fixture) {
                expect(this.event.resolved).toBe(false);
            });
        });

        describe('when all child events are resolved', function(this: Fixture) {
            it('returns true', function(this: Fixture) {
                expect(this.event.resolved).toBe(true);
            });
        });

        describe('when any child event is not resolved', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.childEventSpy2.resolved = false;
            });

            it('returns false', function(this: Fixture) {
                expect(this.event.resolved).toBe(false);
            });
        });
    });
});
