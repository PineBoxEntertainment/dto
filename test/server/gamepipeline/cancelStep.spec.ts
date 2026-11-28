import BaseStep = require('../../../server/game/gamesteps/basestep.js');
interface Fixture { pipeline: GamePipeline; step: BaseStep & { cancelStep?: jasmine.Spy; isComplete?: jasmine.Spy }; existingStep: BaseStep & { queueStep?: jasmine.Spy }; step1: BaseStep; step2: BaseStep; container: {factory: jasmine.Spy}; }
import GamePipeline = require('../../../server/game/gamepipeline.js');

describe('the GamePipeline', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.pipeline = new GamePipeline();
    });

    describe('the cancelStep() function', function(this: Fixture) {
        describe('when the next step is normal', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.step = new BaseStep(null);
                this.pipeline.initialise([this.step]);
            });

            it('should remove the step', function(this: Fixture) {
                this.pipeline.cancelStep();
                expect(this.pipeline.length).toBe(0);
            });
        });

        describe('when the next step is cancellable', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.step = Object.assign(new BaseStep(null), { cancelStep: jasmine.createSpy('cancelStep'), isComplete: jasmine.createSpy('isComplete') });
                this.pipeline.initialise([this.step]);
            });

            it('should call cancelStep on the step', function(this: Fixture) {
                this.pipeline.cancelStep();
                expect(this.step.cancelStep).toHaveBeenCalled();
            });

            it('should keep the step if it is not complete', function(this: Fixture) {
                this.step.isComplete!.and.returnValue(false);
                this.pipeline.cancelStep();
                expect(this.pipeline.length).toBe(1);
            });

            it('should remove the step if it is complete', function(this: Fixture) {
                this.step.isComplete!.and.returnValue(true);
                this.pipeline.cancelStep();
                expect(this.pipeline.length).toBe(0);
            });
        });
    });
});
