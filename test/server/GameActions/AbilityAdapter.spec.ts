import {spyObject, type SpyMethods} from '../../helpers/spies.js';
import {eventSpy} from '../../helpers/eventSpy.js';

type Context = {props: string};
type Props = {props: string};
type Adapter = AbilityAdapter<never, never, never, Context, Props>;
interface Fixture {
    internalActionSpy: SpyMethods<'allow' | 'createEvent'>;
    context: Context;
    internalProps: Props;
    transformedProperties: Props;
    propertyFactory: jasmine.Spy;
    adapter: Adapter;
    event: ReturnType<typeof eventSpy>;
    firstHandler: jasmine.Spy;
    secondHandler: jasmine.Spy;
}
import AbilityAdapter = require('../../../server/game/GameActions/AbilityAdapter');

describe('AbilityAdapter', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.internalActionSpy = spyObject('action', ['allow', 'createEvent']);
        this.context = { props: 'external' };
        this.event = eventSpy('returned event');
        this.firstHandler = jasmine.createSpy('first handler');
        this.secondHandler = jasmine.createSpy('second handler');
    });

    describe('when passed a properties object', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.internalProps = { props: 'internal' };
            this.adapter = new AbilityAdapter<never, never, never, Context, Props>(this.internalActionSpy, this.internalProps);
        });

        describe('allow()', function(this: Fixture) {
            it('should call allow on the internal action with the stored properties', function(this: Fixture) {
                this.adapter.allow(this.context);

                expect(this.internalActionSpy.allow).toHaveBeenCalledWith(jasmine.objectContaining({
                    props: 'internal',
                    context: this.context
                }));
            });

            it('should return the value of the internal allow call', function(this: Fixture) {
                this.internalActionSpy.allow.and.returnValue(true);

                expect(this.adapter.allow(this.context)).toBe(true);
            });
        });

        describe('createEvent()', function(this: Fixture) {
            it('should call createEvent on the internal action with the stored properties', function(this: Fixture) {
                this.adapter.createEvent(this.context);

                expect(this.internalActionSpy.createEvent).toHaveBeenCalledWith(jasmine.objectContaining({
                    props: 'internal',
                    context: this.context
                }));
            });

            it('should return the value of the internal createEvent call', function(this: Fixture) {
                this.internalActionSpy.createEvent.and.returnValue(this.event);

                expect(this.adapter.createEvent(this.context)).toBe(this.event);
            });

            it('adds each post-execution handler to the created event', function(this: Fixture) {
                const chainedEvent = eventSpy('chained event');
                this.internalActionSpy.createEvent.and.returnValue(chainedEvent);

                this.adapter.thenExecute(this.firstHandler).thenExecute(this.secondHandler);
                this.adapter.createEvent(this.context);

                expect(chainedEvent.thenExecute).toHaveBeenCalledWith(this.firstHandler);
                expect(chainedEvent.thenExecute).toHaveBeenCalledWith(this.secondHandler);
            });
        });

        describe('thenExecute()', function(this: Fixture) {
            it('adds the function handler', function(this: Fixture) {
                this.adapter.thenExecute(this.firstHandler);

                expect(this.adapter.thenExecuteHandlers).toContain(this.firstHandler);
            });

            it('returns the adapter', function(this: Fixture) {
                expect(this.adapter.thenExecute(this.firstHandler)).toBe(this.adapter);
            });
        });
    });

    describe('when passed a properties factory method', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.transformedProperties = { props: 'transformed' };
            this.propertyFactory = jasmine.createSpy('propertyFactory');
            this.propertyFactory.and.returnValue(this.transformedProperties);
            this.adapter = new AbilityAdapter<never, never, never, Context, Props>(this.internalActionSpy, this.propertyFactory);
        });

        describe('allow()', function(this: Fixture) {
            it('should call the property factory using the context object', function(this: Fixture) {
                this.adapter.allow(this.context);

                expect(this.propertyFactory).toHaveBeenCalledWith(this.context);
            });

            it('should call allow on the internal action with the transformed', function(this: Fixture) {
                this.adapter.allow(this.context);

                expect(this.internalActionSpy.allow).toHaveBeenCalledWith(jasmine.objectContaining({
                    props: 'transformed',
                    context: this.context
                }));
            });

            it('should return the value of the internal allow call', function(this: Fixture) {
                this.internalActionSpy.allow.and.returnValue(true);

                expect(this.adapter.allow(this.context)).toBe(true);
            });
        });

        describe('createEvent()', function(this: Fixture) {
            it('should call the property factory using the context object', function(this: Fixture) {
                this.adapter.createEvent(this.context);

                expect(this.propertyFactory).toHaveBeenCalledWith(this.context);
            });

            it('should call createEvent on the internal action with the stored properties', function(this: Fixture) {
                this.adapter.createEvent(this.context);

                expect(this.internalActionSpy.createEvent).toHaveBeenCalledWith(jasmine.objectContaining({
                    props: 'transformed',
                    context: this.context
                }));
            });

            it('should return the value of the internal createEvent call', function(this: Fixture) {
                this.internalActionSpy.createEvent.and.returnValue(this.event);

                expect(this.adapter.createEvent(this.context)).toBe(this.event);
            });
        });
    });
});
