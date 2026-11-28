import {spiedGame, spiedPlayer, card as cardFixture} from '../helpers/fixtures.js';
import {costContext} from '../helpers/costContext.js';
import {spyObject, type SpyMethods, type WithSpies} from '../helpers/spies.js';
import type Game from '../../server/game/game.js';
import type {AbilityGameAction} from '../../server/game/types/abilityDefinitions.js';
import type {CardCostContext, CardCostResolution} from '../../server/game/types/cardCosts.js';
type Context = ReturnType<typeof costContext> & {maximum: number; xValue?: number; grCost?: number};
interface Fixture {
    game: WithSpies<Game, 'promptWithMenu' | 'queueStep' | 'resolveGameAction'>;
    context: Context;
    first: SpyMethods<'canPay' | 'pay'> & {resolve?: jasmine.Spy
    }; second: SpyMethods<'canPay' | 'pay'>;
}
import Choice = require('../../server/game/costs/choosecost');
import XPrompt = require('../../server/game/costs/XValuePrompt');
import AnyNumber = require('../../server/game/costs/AnyNumberCost');
import DeckDiscard = require('../../server/game/costs/DiscardFromDeckCost');

describe('Cost choice and variable prompts', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['promptWithMenu', 'queueStep', 'resolveGameAction']);
        this.context = Object.assign(costContext(this.game), {maximum: 0});
        this.first = spyObject('first', ['canPay', 'pay']);
        this.second = spyObject('second', ['canPay', 'pay']);
    });

    it('resolves a choice with no payable costs without opening a prompt', function(this: Fixture) {
        const result = new Choice({First: this.first}).resolve(this.context);
        expect(result).toEqual({resolved: true, value: false});
        expect(this.game.promptWithMenu).not.toHaveBeenCalled();
    });

    it('automatically chooses the only payable cost and retains its raw eligibility result', function(this: Fixture) {
        this.first.canPay.and.returnValue('payable');
        const choice = new Choice({First: this.first, Second: this.second});
        expect(choice.resolve(this.context)).toEqual({resolved: true, value: 'payable'});
        choice.pay(this.context);
        expect(this.first.pay).toHaveBeenCalledWith(this.context);
        expect(this.second.pay).not.toHaveBeenCalled();
    });

    it('preserves the shared result and context when choosing among payable costs', function(this: Fixture) {
        this.first.canPay.and.returnValue(true);
        this.second.canPay.and.returnValue(true);
        const choice = new Choice({First: this.first, Second: this.second});
        const result: CardCostResolution = {resolved: false};
        expect(choice.resolve(this.context, result)).toBe(result);
        expect(result.resolved).toBe(false);
        const prompt = this.game.promptWithMenu.calls.mostRecent().args[2];
        expect(prompt.activePrompt.buttons.map((button: {text: string; arg: number}) => button.text)).toEqual(['First', 'Second']);
        choice.chooseCost(this.context.player, 'Second');
        expect(result).toEqual({resolved: true, value: true});
        choice.pay(this.context);
        expect(this.second.pay).toHaveBeenCalledWith(this.context);
    });

    it('delegates resolving a chosen cost with the same result object', function(this: Fixture) {
        this.first.canPay.and.returnValue(true);
        this.first.resolve = jasmine.createSpy('resolve').and.callFake((_context: Context, result: CardCostResolution) => result);
        const result: CardCostResolution = {resolved: false};
        expect(new Choice({First: this.first}).resolve(this.context, result)).toBe(result);
        expect(this.first.resolve).toHaveBeenCalledWith(this.context, result);
    });

    it('prompts in descending order and stores a reduced X payment', function(this: Fixture) {
        const prompt = new XPrompt(1, 3, this.context, 1);
        expect(prompt.game).toBeUndefined();
        prompt.continue();
        const menu = this.game.promptWithMenu.calls.mostRecent().args[2];
        expect(menu.activePrompt.buttons.map((button: {text: string; arg: number}) => button.arg)).toEqual([3, 2, 1]);
        prompt.resolveCost(this.context.player, 2);
        expect(this.context.xValue).toBe(2);
        expect(this.context.grCost).toBe(1);
    });

    it('retains the pre-existing undefined-X/NaN result for an inverted range', function(this: Fixture) {
        new XPrompt(3, 1, this.context).continue();
        expect(this.context.xValue).toBeUndefined();
        expect(Number.isNaN(this.context.grCost)).toBe(true);
        expect(this.game.promptWithMenu).not.toHaveBeenCalled();
    });

    it('queues an X prompt before resolving and paying its inner cost', function(this: Fixture) {
        const resolve = jasmine.createSpy('resolve').and.callFake((_context: Context, result: CardCostResolution) => result);
        this.first.resolve = resolve;
        this.first.canPay.and.returnValue(true);
        const cost = new AnyNumber<Context>({cost: {...this.first, resolve}, max: context => context.maximum});
        this.context.maximum = 4;
        const result: CardCostResolution = {resolved: false};
        expect(cost.canPay(this.context)).toBe(true);
        expect(cost.resolve(this.context, result)).toBe(result);
        const prompt = this.game.queueStep.calls.mostRecent().args[0];
        expect(prompt.min).toBe(1);
        expect(prompt.max).toBe(4);
        expect(this.first.resolve).toHaveBeenCalledWith(this.context, result);
        cost.pay(this.context);
        expect(this.first.pay).toHaveBeenCalledWith(this.context);
    });

    it('records the deck top during resolution but uses the live deck top when payment executes', function(this: Fixture) {
        const player = spiedPlayer(['moveCard']);
        const first = cardFixture(player);
        first.location = 'draw deck';
        const second = cardFixture(player);
        second.location = 'draw deck';
        player.drawDeck = [first];
        this.context.player = player;
        this.context.addCost = jasmine.createSpy('addCost');
        this.game.resolveGameAction.and.callFake((action: AbilityGameAction<CardCostContext>, context: CardCostContext) => action.createEvent(context).executeHandler());
        const cost = new DeckDiscard();
        expect(cost.resolve(this.context).value).toBe(first);
        player.drawDeck = [second];
        cost.pay(this.context);
        expect(this.context.addCost).toHaveBeenCalledWith('discardFromDeck', first);
        expect(player.moveCard).toHaveBeenCalledWith(second, 'discard pile');
        expect(cost.canUnpay()).toBe(false);
    });
});
