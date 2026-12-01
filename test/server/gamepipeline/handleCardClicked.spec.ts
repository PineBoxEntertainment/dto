import BaseStep = require('../../../server/game/gamesteps/basestep.js');
import GamePipeline = require('../../../server/game/gamepipeline.js');

describe('the GamePipeline', function() {
    let pipeline: GamePipeline;
    const step = new BaseStep(null);
    const player = {};
    const card = {};

    beforeEach(function() {
        pipeline = new GamePipeline();
    });

    describe('the handleCardClicked() function', function() {
        describe('when the pipeline is empty', function() {
            beforeEach(() => {
                pipeline.initialise([]);
            });

            it('should return false', function() {
                expect(pipeline.handleCardClicked(player, card)).toBe(false);
            });
        });

        describe('when the step returns false', () => {
            beforeEach(() => {
                pipeline.initialise([step]);
                spyOn(step, 'onCardClicked').and.returnValue(false);
            });

            it('should call the onCardClicked handler', () => {
                pipeline.handleCardClicked(player, card);
                expect(step.onCardClicked).toHaveBeenCalledWith(player, card);
            });

            it('should return false', function() {
                expect(pipeline.handleCardClicked(player, card)).toBe(false);
            });
        });

        describe('when the step returns true', () => {
            beforeEach(() => {
                pipeline.initialise([step]);
                spyOn(step, 'onCardClicked').and.returnValue(true);
            });

            it('should call the onCardClicked handler', () => {
                pipeline.handleCardClicked(player, card);
                expect(step.onCardClicked).toHaveBeenCalledWith(player, card);
            });

            it('should return true', function() {
                expect(pipeline.handleCardClicked(player, card)).toBe(true);
            });
        });
    });
});
