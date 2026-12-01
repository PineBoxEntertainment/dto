import BaseStep = require('../../../server/game/gamesteps/basestep.js');
import GamePipeline = require('../../../server/game/gamepipeline.js');

describe('the GamePipeline', function() {
    let pipeline: GamePipeline;
    const step = new BaseStep(null);
    const player = {};
    const arg = {};
    const method = 'method';

    beforeEach(function() {
        pipeline = new GamePipeline();
    });

    describe('the handleMenuCommand() function', function() {
        describe('when the pipeline is empty', function() {
            beforeEach(() => {
                pipeline.initialise([]);
            });

            it('should return false', function() {
                expect(pipeline.handleMenuCommand(player, arg, method)).toBe(false);
            });
        });

        describe('when the step returns false', () => {
            beforeEach(() => {
                pipeline.initialise([step]);
                spyOn(step, 'onMenuCommand').and.returnValue(false);
            });

            it('should call the onMenuCommand handler', () => {
                pipeline.handleMenuCommand(player, arg, method, 'foo');
                expect(step.onMenuCommand).toHaveBeenCalledWith(player, arg, method, 'foo');
            });

            it('should return false', function() {
                expect(pipeline.handleMenuCommand(player, arg, method)).toBe(false);
            });
        });

        describe('when the step returns true', () => {
            beforeEach(() => {
                pipeline.initialise([step]);
                spyOn(step, 'onMenuCommand').and.returnValue(true);
            });

            it('should call the onMenuCommand handler', () => {
                pipeline.handleMenuCommand(player, arg, method, 'foo');
                expect(step.onMenuCommand).toHaveBeenCalledWith(player, arg, method, 'foo');
            });

            it('should return true', function() {
                expect(pipeline.handleMenuCommand(player, arg, method)).toBe(true);
            });
        });
    });
});
