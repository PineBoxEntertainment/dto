import {spiedCard, spiedGame} from '../../helpers/fixtures.js';
import {defined} from '../../helpers/assertions.js';
import type {WithSpies} from '../../helpers/spies.js';
import type DrawCard from '../../../server/game/drawcard.js';
type Context = Parameters<ReturnType<typeof Effects.dynamicKeywords>['apply']>[1];
interface Fixture {
    context: Context;
    calculateMethod: jasmine.Spy;
    card1: WithSpies<DrawCard, 'addKeyword' | 'removeKeyword'>;
    card2: WithSpies<DrawCard, 'addKeyword' | 'removeKeyword'>;
    effect: ReturnType<typeof Effects.dynamicKeywords>;
}
import Effects = require('../../../server/game/effects.js');

describe('Effects.dynamicKeywords', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        const game = spiedGame(['applyGameAction']);
        const source = spiedCard([]);
        this.context = {game, source, player: source.controller};
        game.applyGameAction.and.callFake((_action: unknown, card: DrawCard, callback: (card: DrawCard) => unknown) => callback(card));
        this.calculateMethod = jasmine.createSpy('calculateMethod');

        this.card1 = spiedCard(['addKeyword', 'removeKeyword']);
        this.card1.uuid = '1111';
        this.card2 = spiedCard(['addKeyword', 'removeKeyword']);
        this.card2.uuid = '2222';

        this.effect = Effects.dynamicKeywords(this.calculateMethod);
    });

    describe('apply()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.calculateMethod.and.returnValue(['keyword1', 'keyword2']);
            this.effect.apply(this.card1, this.context);
            this.calculateMethod.and.returnValue(['keyword3']);
            this.effect.apply(this.card2, this.context);
        });

        it('should modify keywords based on the result of the calculate method', function(this: Fixture) {
            expect(this.card1.addKeyword).toHaveBeenCalledWith('keyword1');
            expect(this.card1.addKeyword).toHaveBeenCalledWith('keyword2');
            expect(this.card2.addKeyword).toHaveBeenCalledWith('keyword3');
        });

        it('should store the modifier for each card on context', function(this: Fixture) {
            expect(Object.keys(defined(this.context.dynamicKeywords)).length).toBe(2);
        });
    });

    describe('reapply()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.calculateMethod.and.returnValue(['keyword1']);
            this.effect.apply(this.card1, this.context);
            this.calculateMethod.and.returnValue(['keyword2']);
            this.effect.reapply(this.card1, this.context);
        });

        it('should change keywords', function(this: Fixture) {
            expect(this.card1.removeKeyword).toHaveBeenCalledWith('keyword1');
            expect(this.card1.addKeyword).toHaveBeenCalledWith('keyword2');
        });
    });

    describe('unapply()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.calculateMethod.and.returnValue(['keyword1', 'keyword2']);
            this.effect.apply(this.card1, this.context);
            this.calculateMethod.and.returnValue(['keyword3']);
            this.effect.apply(this.card2, this.context);
        });

        it('should remove the previously added keywords', function(this: Fixture) {
            this.effect.unapply(this.card1, this.context);
            this.effect.unapply(this.card2, this.context);
            expect(this.card1.removeKeyword).toHaveBeenCalledWith('keyword1');
            expect(this.card1.removeKeyword).toHaveBeenCalledWith('keyword2');
            expect(this.card2.removeKeyword).toHaveBeenCalledWith('keyword3');
        });
    });
});
