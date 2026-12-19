import {spyObject, type SpyMethods} from '../helpers/spies.js';
import {eventSpy} from '../helpers/eventSpy.js';
interface Fixture { event: Event<{foo: string}> & {foo: string}; childEventSpy: ReturnType<typeof eventSpy>; emitterSpy: SpyMethods<'emit'>; handlerSpy: jasmine.Spy; replacementHandlerSpy: jasmine.Spy; parentEventSpy: SpyMethods<'onChildCancelled'>; concurrent: ReturnType<typeof eventSpy>; }
import Event = require('../../server/game/event.js');

describe('Event', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.childEventSpy = eventSpy('childEvent');
    });

    describe('constructor', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = new Event('onEvent', { foo: 'bar' }).withPayload();
        });

        it('should merge parameters onto the event', function(this: Fixture) {
            expect(this.event.foo).toBe('bar');
        });

        it('should throw an exception if a reserved property name is used in the parameters', function(this: Fixture) {
            expect(function(this: Fixture) {
                new Event('onEvent', { parent: 'foo' });
            }).toThrowError(/parent/);
        });
    });

    describe('emitTo', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = new Event('onEvent', { foo: 'bar' }).withPayload();
            this.emitterSpy = spyObject('emitter', ['emit']);
        });

        describe('when called without a suffix', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.emitTo(this.emitterSpy);
            });

            it('should send the event to the emitter', function(this: Fixture) {
                expect(this.emitterSpy.emit).toHaveBeenCalledWith('onEvent', this.event);
            });
        });

        describe('when called with a suffix', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.emitTo(this.emitterSpy, 'suffix');
            });

            it('should send the event to the emitter with the suffix concated to the name', function(this: Fixture) {
                expect(this.emitterSpy.emit).toHaveBeenCalledWith('onEvent:suffix', this.event);
            });
        });

        describe('when the event has children', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.addChildEvent(this.childEventSpy);
                this.event.emitTo(this.emitterSpy, 'suffix');
            });

            it('should call emitTo on the children', function(this: Fixture) {
                expect(this.childEventSpy.emitTo).toHaveBeenCalledWith(this.emitterSpy, 'suffix');
            });
        });
    });

    describe('executeHandler', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.handlerSpy = jasmine.createSpy('handler');
            this.event = new Event('onEvent', { foo: 'bar' }, this.handlerSpy).withPayload();
        });

        it('should call the handler with appropriate parameters', function(this: Fixture) {
            this.event.executeHandler();
            expect(this.handlerSpy).toHaveBeenCalledWith(this.event);
        });

        describe('when the handler has been replaced', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.replacementHandlerSpy = jasmine.createSpy('replacementHandler');
                this.event.replaceHandler(this.replacementHandlerSpy);
                this.event.executeHandler();
            });

            it('should call the replacement handler', function(this: Fixture) {
                expect(this.replacementHandlerSpy).toHaveBeenCalledWith(this.event);
            });

            it('should not call the original handler', function(this: Fixture) {
                expect(this.handlerSpy).not.toHaveBeenCalled();
            });
        });

        describe('when the event has children', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.addChildEvent(this.childEventSpy);
                this.event.executeHandler();
            });

            it('should call executeHandler on the children', function(this: Fixture) {
                expect(this.childEventSpy.executeHandler).toHaveBeenCalled();
            });
        });
    });

    describe('cancel', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = new Event('onEvent', { foo: 'bar' }).withPayload();
        });

        it('should mark the event as cancelled', function(this: Fixture) {
            this.event.cancel();
            expect(this.event.cancelled).toBe(true);
        });

        describe('when the event has children', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.addChildEvent(this.childEventSpy);
                this.event.cancel();
            });

            it('should call cancel on the children', function(this: Fixture) {
                expect(this.childEventSpy.cancel).toHaveBeenCalled();
            });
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
            this.event = new Event('onEvent', { foo: 'bar' }).withPayload();
            this.event.addChildEvent(this.childEventSpy);
        });

        it('should add the child to the list of children', function(this: Fixture) {
            expect(this.event.childEvents).toContain(this.childEventSpy);
        });

        it('should set the parent for the child', function(this: Fixture) {
            expect(this.childEventSpy.parent).toBe(this.event);
        });
    });

    describe('onChildCancelled', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = new Event('onEvent', { foo: 'bar' }).withPayload();
            this.event.addChildEvent(this.childEventSpy);
            this.event.onChildCancelled(this.childEventSpy);
        });

        it('should remove the specified event from the list', function(this: Fixture) {
            expect(this.event.childEvents).not.toContain(this.childEventSpy);
        });
    });

    describe('getConcurrentEvents', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = new Event('onEvent', { foo: 'bar' }).withPayload();
        });

        it('should return an array with the event', function(this: Fixture) {
            expect(this.event.getConcurrentEvents()).toEqual([this.event]);
        });

        describe('when the event has children', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.concurrent = eventSpy('concurrent');
                this.childEventSpy.getConcurrentEvents.and.returnValue([this.concurrent]);
                this.event.addChildEvent(this.childEventSpy);
            });

            it('should return an array with itself and the concurrent events for its children', function(this: Fixture) {
                expect(this.event.getConcurrentEvents()).toEqual([this.event, this.concurrent]);
            });
        });
    });

    describe('resolved', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = new Event('onEvent', { foo: 'bar' }).withPayload();
        });

        describe('when the event is cancelled', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.cancel();
            });

            it('returns false', function(this: Fixture) {
                expect(this.event.resolved).toBe(false);
            });
        });

        describe('when there are no amounts', function(this: Fixture) {
            it('returns true', function(this: Fixture) {
                expect(this.event.resolved).toBe(true);
            });
        });
    });
});
