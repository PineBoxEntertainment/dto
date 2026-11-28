import {spiedCard, spiedGame} from '../../helpers/fixtures.js';
import {defined} from '../../helpers/assertions.js';
import type {WithSpies} from '../../helpers/spies.js';
import type DrawCard from '../../../server/game/drawcard.js';
type Context = Parameters<ReturnType<typeof Effects.dynamicBullets>['apply']>[1];
interface Fixture {
    context: Context;
    calculateMethod: jasmine.Spy;
    card1: WithSpies<DrawCard, 'modifyBullets'>;
    card2: WithSpies<DrawCard, 'modifyBullets'>;
    effect: ReturnType<typeof Effects.dynamicBullets>;
}
import Effects = require('../../../server/game/effects.js');

describe('Effects.dynamicBullets', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        const game = spiedGame(['applyGameAction']);
        const source = spiedCard([]);
        this.context = {game, source, player: source.controller};
        game.applyGameAction.and.callFake((_action: unknown, card: DrawCard, callback: (card: DrawCard) => unknown) => callback(card));
        this.calculateMethod = jasmine.createSpy('calculateMethod');

        this.card1 = spiedCard(["modifyBullets"]);
        this.card1.uuid = '1111';
        this.card2 = spiedCard(["modifyBullets"]);
        this.card2.uuid = '2222';

        this.effect = Effects.dynamicBullets(this.calculateMethod);
    });

    describe('apply()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.calculateMethod.and.returnValue(3);
            this.effect.apply(this.card1, this.context);
            this.calculateMethod.and.returnValue(4);
            this.effect.apply(this.card2, this.context);
        });

        it('should modify bullets based on the result of the calculate method', function(this: Fixture) {
            expect(this.card1.modifyBullets).toHaveBeenCalledWith(3, true, true);
            expect(this.card2.modifyBullets).toHaveBeenCalledWith(4, true, true);
        });

        it('should store the modifier for each card on context', function(this: Fixture) {
            expect(Object.keys(defined(this.context.dynamicBullets)).length).toBe(2);
        });
    });

    describe('reapply()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.calculateMethod.and.returnValue(3);
            this.effect.apply(this.card1, this.context);
            this.calculateMethod.and.returnValue(4);
            this.effect.reapply(this.card1, this.context);
        });

        it('should increase the bullets by the difference', function(this: Fixture) {
            expect(this.card1.modifyBullets).toHaveBeenCalledWith(1, true, true);
        });
    });

    describe('unapply()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.calculateMethod.and.returnValue(3);
            this.effect.apply(this.card1, this.context);
            this.calculateMethod.and.returnValue(4);
            this.effect.apply(this.card2, this.context);
        });

        it('should reduce the previously applied value', function(this: Fixture) {
            this.effect.unapply(this.card1, this.context);
            this.effect.unapply(this.card2, this.context);
            expect(this.card1.modifyBullets).toHaveBeenCalledWith(-3, false, true);
            expect(this.card2.modifyBullets).toHaveBeenCalledWith(-4, false, true);
        });
    });
});
