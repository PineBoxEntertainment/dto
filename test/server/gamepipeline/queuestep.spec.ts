import BaseStep = require('../../../server/game/gamesteps/basestep.js');
interface Fixture { pipeline: GamePipeline; step: BaseStep & { cancelStep?: jasmine.Spy; isComplete?: jasmine.Spy }; existingStep: BaseStep & { queueStep?: jasmine.Spy }; step1: BaseStep; step2: BaseStep; container: {factory: jasmine.Spy}; }
import GamePipeline = require('../../../server/game/gamepipeline.js');

describe('the GamePipeline', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.step = new BaseStep(null);
        this.pipeline = new GamePipeline();
    });

    describe('the queueStep() function', function(this: Fixture) {
        describe('when the pipeline is empty', function(this: Fixture) {
            it('should add the step directly to the pipeline', function(this: Fixture) {
                this.pipeline.queueStep(this.step);
                expect(this.pipeline.length).toBe(1);
                expect(this.pipeline.pipeline[0]).toBe(this.step);
            });

            it('should leave the queue empty', function(this: Fixture) {
                this.pipeline.queueStep(this.step);
                expect(this.pipeline.queue.length).toBe(0);
            });
        });

        describe('when the pipeline is not empty', function(this: Fixture) {
            describe('when the next step is normal', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.existingStep = new BaseStep(null);
                    this.pipeline.initialise([this.existingStep]);
                });

                it('should not modify the pipeline', function(this: Fixture) {
                    this.pipeline.queueStep(this.step);
                    expect(this.pipeline.length).toBe(1);
                });

                it('should add it to the queue', function(this: Fixture) {
                    this.pipeline.queueStep(this.step);
                    expect(this.pipeline.queue.length).toBe(1);
                    expect(this.pipeline.queue[0]).toBe(this.step);
                });
            });

            describe('when the next step is queueable', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.existingStep = Object.assign(new BaseStep(null), { queueStep: jasmine.createSpy('queueStep') });
                    this.pipeline.initialise([this.existingStep]);
                });

                it('should call queueStep on the existing step', function(this: Fixture) {
                    this.pipeline.queueStep(this.step);
                    expect(this.existingStep.queueStep).toHaveBeenCalledWith(this.step);
                });

                it('should not modify the pipeline', function(this: Fixture) {
                    this.pipeline.queueStep(this.step);
                    expect(this.pipeline.length).toBe(1);
                });

                it('should leave the queue empty', function(this: Fixture) {
                    this.pipeline.queueStep(this.step);
                    expect(this.pipeline.queue.length).toBe(0);
                });
            });
        });
    });
});
