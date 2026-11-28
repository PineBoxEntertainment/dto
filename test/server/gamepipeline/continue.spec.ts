interface Fixture { pipeline: GamePipeline; step: BaseStep & { cancelStep?: jasmine.Spy; isComplete?: jasmine.Spy }; existingStep: BaseStep & { queueStep?: jasmine.Spy }; step1: BaseStep; step2: BaseStep; container: {factory: jasmine.Spy}; }
import BaseStep = require('../../../server/game/gamesteps/basestep.js');
import GamePipeline = require('../../../server/game/gamepipeline.js');

describe('the GamePipeline', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.pipeline = new GamePipeline();
        this.step1 = new BaseStep(null);
        this.step2 = new BaseStep(null);
    });

    describe('the continue() function', function(this: Fixture) {
        describe('when the pipeline is empty', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.pipeline.initialise([]);
            });

            it('should return true', function(this: Fixture) {
                expect(this.pipeline.continue()).toBe(true);
            });
        });

        describe('when a steps continue function returns false', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                spyOn(this.step1, 'continue').and.returnValue(false);
                spyOn(this.step2, 'continue').and.returnValue(true);
                this.pipeline.initialise([this.step1, this.step2]);
            });

            it('should return false', function(this: Fixture) {
                expect(this.pipeline.continue()).toBe(false);
            });

            it('should not call continue on later steps', function(this: Fixture) {
                this.pipeline.continue();
                expect(this.step2.continue).not.toHaveBeenCalled();
            });
        });

        describe('when a steps continue function returns true', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                spyOn(this.step1, 'continue').and.returnValue(true);
                spyOn(this.step2, 'continue').and.returnValue(true);
                this.pipeline.initialise([this.step1, this.step2]);
            });

            it('should return true', function(this: Fixture) {
                expect(this.pipeline.continue()).toBe(true);
            });

            it('should call continue on each step', function(this: Fixture) {
                this.pipeline.continue();
                expect(this.step1.continue).toHaveBeenCalled();
                expect(this.step2.continue).toHaveBeenCalled();
            });
        });

        describe('when a steps continue function lacks a return value', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                spyOn(this.step1, 'continue').and.returnValue(undefined);
                spyOn(this.step2, 'continue').and.returnValue(undefined);
                this.pipeline.initialise([this.step1, this.step2]);
            });

            it('should return true', function(this: Fixture) {
                expect(this.pipeline.continue()).toBe(true);
            });

            it('should call continue on each step', function(this: Fixture) {
                this.pipeline.continue();
                expect(this.step1.continue).toHaveBeenCalled();
                expect(this.step2.continue).toHaveBeenCalled();
            });
        });

        describe('when a step queues more steps', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                spyOn(this.step1, 'continue').and.callFake(() => {
                    this.pipeline.queueStep(this.step2);
                    return false;
                });
                spyOn(this.step2, 'continue').and.returnValue(false);
                this.pipeline.initialise([this.step1]);
            });

            it('should call continue on the queued step', function(this: Fixture) {
                this.pipeline.continue();
                expect(this.step2.continue).toHaveBeenCalled();
            });

            it('should place the queued step before the executed step', function(this: Fixture) {
                this.pipeline.continue();
                expect(this.pipeline.pipeline[0]).toBe(this.step2);
                expect(this.pipeline.pipeline[1]).toBe(this.step1);
            });
        });

        describe('when a step is a factory function', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.container = {
                    factory: jasmine.createSpy('factory').and.callFake(() => this.step1)
                };
                // Setup a failing step so execution can happen multiple times.
                spyOn(this.step1, 'continue').and.returnValue(false);
                this.pipeline.initialise([this.container.factory]);
            });

            it('should only call the factory once', function(this: Fixture) {
                this.pipeline.continue();
                this.pipeline.continue();
                expect(this.container.factory.calls.count()).toBe(1);
            });

            it('should inline the factory-created step', function(this: Fixture) {
                this.pipeline.continue();
                expect(this.pipeline.pipeline[0]).toBe(this.step1);
            });
        });
    });
});
