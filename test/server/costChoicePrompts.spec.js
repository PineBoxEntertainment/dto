const Choice = require('../../server/game/costs/choosecost');
const XPrompt = require('../../server/game/costs/XValuePrompt');
const AnyNumber = require('../../server/game/costs/AnyNumberCost');
const DeckDiscard = require('../../server/game/costs/DiscardFromDeckCost');

describe('Cost choice and variable prompts', function() {
    beforeEach(function() {
        this.game = jasmine.createSpyObj('game', ['promptWithMenu', 'queueStep', 'resolveGameAction']);
        this.context = {game: this.game, player: {}, source: {title: 'source'}};
        this.first = jasmine.createSpyObj('first', ['canPay', 'pay']);
        this.second = jasmine.createSpyObj('second', ['canPay', 'pay']);
    });

    it('resolves a choice with no payable costs without opening a prompt', function() {
        const result = new Choice({First: this.first}).resolve(this.context);
        expect(result).toEqual({resolved: true, value: false});
        expect(this.game.promptWithMenu).not.toHaveBeenCalled();
    });

    it('automatically chooses the only payable cost and retains its raw eligibility result', function() {
        this.first.canPay.and.returnValue('payable');
        const choice = new Choice({First: this.first, Second: this.second});
        expect(choice.resolve(this.context)).toEqual({resolved: true, value: 'payable'});
        choice.pay(this.context);
        expect(this.first.pay).toHaveBeenCalledWith(this.context);
        expect(this.second.pay).not.toHaveBeenCalled();
    });

    it('preserves the shared result and context when choosing among payable costs', function() {
        this.first.canPay.and.returnValue(true);
        this.second.canPay.and.returnValue(true);
        const choice = new Choice({First: this.first, Second: this.second});
        const result = {resolved: false};
        expect(choice.resolve(this.context, result)).toBe(result);
        expect(result.resolved).toBe(false);
        const prompt = this.game.promptWithMenu.calls.mostRecent().args[2];
        expect(prompt.activePrompt.buttons.map(button => button.text)).toEqual(['First', 'Second']);
        choice.chooseCost(this.context.player, 'Second');
        expect(result).toEqual({resolved: true, value: true});
        choice.pay(this.context);
        expect(this.second.pay).toHaveBeenCalledWith(this.context);
    });

    it('delegates resolving a chosen cost with the same result object', function() {
        this.first.canPay.and.returnValue(true);
        this.first.resolve = jasmine.createSpy('resolve').and.callFake((_context, result) => result);
        const result = {resolved: false};
        expect(new Choice({First: this.first}).resolve(this.context, result)).toBe(result);
        expect(this.first.resolve).toHaveBeenCalledWith(this.context, result);
    });

    it('prompts in descending order and stores a reduced X payment', function() {
        const prompt = new XPrompt(1, 3, this.context, 1);
        expect(prompt.game).toBeUndefined();
        prompt.continue();
        const menu = this.game.promptWithMenu.calls.mostRecent().args[2];
        expect(menu.activePrompt.buttons.map(button => button.arg)).toEqual([3, 2, 1]);
        prompt.resolveCost(this.context.player, 2);
        expect(this.context.xValue).toBe(2);
        expect(this.context.grCost).toBe(1);
    });

    it('retains the pre-existing undefined-X/NaN result for an inverted range', function() {
        new XPrompt(3, 1, this.context).continue();
        expect(this.context.xValue).toBeUndefined();
        expect(Number.isNaN(this.context.grCost)).toBe(true);
        expect(this.game.promptWithMenu).not.toHaveBeenCalled();
    });

    it('queues an X prompt before resolving and paying its inner cost', function() {
        this.first.resolve = jasmine.createSpy('resolve').and.callFake((_context, result) => result);
        this.first.canPay.and.returnValue(true);
        const cost = new AnyNumber({cost: this.first, max: context => context.maximum});
        this.context.maximum = 4;
        const result = {resolved: false};
        expect(cost.canPay(this.context)).toBe(true);
        expect(cost.resolve(this.context, result)).toBe(result);
        const prompt = this.game.queueStep.calls.mostRecent().args[0];
        expect(prompt.min).toBe(1);
        expect(prompt.max).toBe(4);
        expect(this.first.resolve).toHaveBeenCalledWith(this.context, result);
        cost.pay(this.context);
        expect(this.first.pay).toHaveBeenCalledWith(this.context);
    });

    it('records the deck top during resolution but uses the live deck top when payment executes', function() {
        const player = jasmine.createSpyObj('player', ['moveCard']);
        const first = {location: 'draw deck', gamelocation: '', controller: player, allowGameAction: () => true, createSnapshot: () => ({})};
        const second = Object.assign({}, first);
        player.drawDeck = [first];
        this.context.player = player;
        this.context.addCost = jasmine.createSpy('addCost');
        this.game.resolveGameAction.and.callFake((action, context) => action.createEvent(context).executeHandler());
        const cost = new DeckDiscard();
        expect(cost.resolve(this.context).value).toBe(first);
        player.drawDeck = [second];
        cost.pay(this.context);
        expect(this.context.addCost).toHaveBeenCalledWith('discardFromDeck', first);
        expect(player.moveCard).toHaveBeenCalledWith(second, 'discard pile');
        expect(cost.canUnpay()).toBe(false);
    });
});
