import {spyObject, type SpyMethods} from '../../helpers/spies.js';
import {eventSpy} from '../../helpers/eventSpy.js';

type Context = {props: string};
type Action = SimultaneousAction<never, never, never, Context>;
interface Fixture {
    actionSpy1: SpyMethods<'allow' | 'createEvent'>;
    actionSpy2: SpyMethods<'allow' | 'createEvent'>;
    actionFactorySpy: jasmine.Spy;
    context: Context;
    action: Action;
    event: ReturnType<Action['createEvent']>;
}
import SimultaneousAction = require('../../../server/game/GameActions/SimultaneousAction');

describe('SimultaneousAction', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.actionSpy1 = spyObject('action', ['allow', 'createEvent']);
        this.actionSpy1.createEvent.and.returnValue(Object.assign(eventSpy('resolved event'), {resolved: true}));
        this.actionSpy2 = spyObject('action', ['allow', 'createEvent']);
        this.actionSpy2.createEvent.and.returnValue(Object.assign(eventSpy('resolved event'), {resolved: true}));
        this.context = { props: 'external' };
    });

    describe('when passed an array of actions', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.action = new SimultaneousAction<never, never, never, Context>([this.actionSpy1, this.actionSpy2]);
        });

        describe('allow()', function(this: Fixture) {
            it('returns true if at least one action is allowed', function(this: Fixture) {
                this.actionSpy1.allow.and.returnValue(false);
                this.actionSpy2.allow.and.returnValue(true);

                expect(this.action.allow(this.context)).toBe(true);
            });

            it('returns false if all actions are not allowed', function(this: Fixture) {
                this.actionSpy1.allow.and.returnValue(false);
                this.actionSpy2.allow.and.returnValue(false);

                expect(this.action.allow(this.context)).toBe(false);
            });
        });

        describe('createEvent()', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.actionSpy1.allow.and.returnValue(false);
                this.actionSpy2.allow.and.returnValue(true);
                this.event = this.action.createEvent(this.context);
            });

            it('does not create events for non-allowed actions', function(this: Fixture) {
                expect(this.actionSpy1.createEvent).not.toHaveBeenCalled();
            });

            it('creates events for allowed actions', function(this: Fixture) {
                expect(this.actionSpy2.createEvent).toHaveBeenCalledWith(this.context);
            });

            it('creates null events for non-allowed actions', function(this: Fixture) {
                expect(this.event.childEvents[0].constructor.name).toBe('NullEvent');
                expect(this.event.resolved).toBe(false);
            });
        });
    });

    describe('when passed a factory method', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.actionFactorySpy = jasmine.createSpy('factory');
            this.actionFactorySpy.and.returnValue([this.actionSpy1, this.actionSpy2]);
            this.action = new SimultaneousAction<never, never, never, Context>(this.actionFactorySpy);
        });

        describe('allow()', function(this: Fixture) {
            it('creates the actions using the context', function(this: Fixture) {
                this.action.allow(this.context);

                expect(this.actionFactorySpy).toHaveBeenCalledWith(this.context);
            });

            it('returns true if at least one action is allowed', function(this: Fixture) {
                this.actionSpy1.allow.and.returnValue(false);
                this.actionSpy2.allow.and.returnValue(true);

                expect(this.action.allow(this.context)).toBe(true);
            });

            it('returns false if all actions are not allowed', function(this: Fixture) {
                this.actionSpy1.allow.and.returnValue(false);
                this.actionSpy2.allow.and.returnValue(false);

                expect(this.action.allow(this.context)).toBe(false);
            });
        });

        describe('createEvent()', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.actionSpy1.allow.and.returnValue(false);
                this.actionSpy2.allow.and.returnValue(true);
                this.event = this.action.createEvent(this.context);
            });

            it('creates the actions using the context', function(this: Fixture) {
                this.action.allow(this.context);

                expect(this.actionFactorySpy).toHaveBeenCalledWith(this.context);
            });

            it('does not create events for non-allowed actions', function(this: Fixture) {
                expect(this.actionSpy1.createEvent).not.toHaveBeenCalled();
            });

            it('creates events for allowed actions', function(this: Fixture) {
                expect(this.actionSpy2.createEvent).toHaveBeenCalledWith(this.context);
            });

            it('creates null events for non-allowed actions', function(this: Fixture) {
                expect(this.event.childEvents[0].constructor.name).toBe('NullEvent');
                expect(this.event.resolved).toBe(false);
            });
        });
    });
});
