const Self = require('../../server/game/costs/SelfCost');
const Parent = require('../../server/game/costs/ParentCost');
const Specific = require('../../server/game/costs/SpecificCardCost');
const Select = require('../../server/game/costs/SelectCardCost');
const Builder = require('../../server/game/costs/CostBuilder');

describe('Card cost selection and history', function() {
    beforeEach(function() {
        this.action = jasmine.createSpyObj('action', ['isEligible', 'pay', 'unpay']);
        this.action.name = 'boot';
        this.action.isEligible.and.returnValue(true);
        this.source = {isTotem: () => false};
        this.game = jasmine.createSpyObj('game', ['promptForSelect']);
        this.context = {
            source: this.source, game: this.game, player: {},
            addCost: jasmine.createSpy('addCost'), getCostValuesFor: jasmine.createSpy('getCostValuesFor')
        };
    });

    it('records the original source and pays the stored self-cost history', function() {
        const cost = new Self(this.action);
        const original = this.source;
        const result = cost.resolve(this.context);
        this.context.getCostValuesFor.and.returnValue([original]);
        this.context.source = {};
        cost.pay(this.context);
        expect(result.value).toBe(original);
        expect(this.context.addCost).toHaveBeenCalledWith('selfboot', original);
        expect(this.context.getCostValuesFor).toHaveBeenCalledWith('selfboot');
        expect(this.action.pay).toHaveBeenCalledWith([original], this.context);
    });

    it('uses the configured reversal action and the current source when undoing a self cost', function() {
        const reverse = jasmine.createSpyObj('reverse', ['isEligible', 'pay']);
        reverse.isEligible.and.returnValue(true);
        const cost = new Self(this.action, reverse);
        expect(cost.canUnpay(this.context)).toBe(true);
        cost.unpay(this.context);
        expect(reverse.pay).toHaveBeenCalledWith([this.source], this.context);
        expect(new Self(this.action).canUnpay(this.context)).toBe(false);
    });

    it('chooses the totem location card and falls back to its attachment parent', function() {
        const location = {attachments: []};
        const parent = {};
        this.source.isTotem = () => true;
        this.source.locationCard = location;
        this.source.parent = parent;
        const cost = new Parent(this.action);
        expect(cost.getParentToBoot(this.context)).toBe(location);
        this.source.locationCard = null;
        expect(cost.getParentToBoot(this.context)).toBe(parent);
        expect(cost.resolve(this.context).value).toBe(parent);
        expect(this.context.addCost).toHaveBeenCalledWith('parentboot', parent);
    });

    it('rejects absent parents and parents belonging to another controller', function() {
        const cost = new Parent(this.action);
        expect(cost.canPay(this.context)).toBe(false);
        this.source.parent = {controller: {equals: () => false}};
        expect(cost.canPay(this.context)).toBe(false);
        expect(this.action.isEligible).not.toHaveBeenCalled();
    });

    it('evaluates a specific-card factory during checks/resolution and pays its recorded history', function() {
        const selected = {};
        const factory = jasmine.createSpy('factory').and.returnValue(selected);
        const cost = new Specific(this.action, factory);
        expect(cost.canPay(this.context)).toBe(true);
        expect(cost.resolve(this.context).value).toBe(selected);
        this.context.getCostValuesFor.and.returnValue([selected]);
        cost.pay(this.context);
        expect(factory.calls.count()).toBe(2);
        expect(this.action.pay).toHaveBeenCalledWith([selected], this.context);
    });

    it('resolves selected costs and keeps the payment array for undoing', function() {
        const cost = new Select(this.action, {cardCondition: () => true});
        const result = cost.resolve(this.context);
        const prompt = this.game.promptForSelect.calls.mostRecent().args[1];
        const selected = [{}];
        expect(prompt.onSelect(this.context.player, selected)).toBe(true);
        expect(this.context.addCost).toHaveBeenCalledWith('boot', selected);
        expect(result).toEqual({resolved: true, value: true});
        this.context.getCostValuesFor.and.returnValue(selected);
        cost.pay(this.context);
        this.context.getCostValuesFor.and.returnValue([]);
        cost.unpay(this.context);
        expect(this.action.unpay).toHaveBeenCalledWith(selected, this.context);
    });

    it('resolves optional cost cancellation without inventing a selected card', function() {
        const cost = new Select(this.action, {cardCondition: () => true, optional: true});
        const result = cost.resolve(this.context);
        this.game.promptForSelect.calls.mostRecent().args[1].onCancel();
        expect(result).toEqual({resolved: true, value: true});
        expect(this.context.addCost).not.toHaveBeenCalled();
    });

    it('builds exact and unlimited selections with their original titles and optional flags', function() {
        const builder = new Builder(this.action, {selectMultiple: number => `Choose ${number}`, selectAny: 'Choose any'});
        const exact = builder.selectMultiple(2);
        expect(exact.activePromptTitle).toBe('Choose 2');
        expect(exact.selector.numCards).toBe(2);
        const any = builder.selectAny(() => true, false);
        expect(any.activePromptTitle).toBe('Choose any');
        expect(any.proceedOnCancel).toBe(false);
        expect(builder.parent().name).toBe('parentboot');
    });
});
