const EventEmitter = require('events');
const TechniqueAction = require('../../server/game/techniqueaction.js');

describe('Technique execution compatibility', function() {
    beforeEach(function() {
        this.game = new EventEmitter();
        Object.assign(this.game, {
            addMessage: jasmine.createSpy('message'), addAlert: jasmine.createSpy('alert'),
            getAvailableKfDudes: jasmine.createSpy('candidates'), promptForSelect: jasmine.createSpy('select'),
            promptForYesNo: jasmine.createSpy('combo'), resolveGameAction: jasmine.createSpy('resolve').and.returnValue({thenExecute: () => {}})
        });
        this.player = {pullForKungFu: jasmine.createSpy('pull'), moveCard: jasmine.createSpy('move')};
        this.card = {getType: () => 'action', hasKeyword: () => true, code: 'source', abilities: {actions: []}};
        this.success = jasmine.createSpy('success');
        this.fail = jasmine.createSpy('fail');
        this.action = new TechniqueAction(this.game, this.card, {onSuccess: this.success, onFail: this.fail,
            combo: () => true, handler: () => true});
        this.context = this.action.createContext(this.player);
        this.dude = {value: 15, abilities: {actions: []}, getKungFuRating: () => 3, isParticipating: () => true};
    });

    it('keeps raw combo eligibility and skips execution when the performer was cancelled', function() {
        this.context.comboNumber = 2;
        expect(this.action.canBePerformed(this.context)).toBe(2);
        expect(this.game.getAvailableKfDudes).not.toHaveBeenCalled();
        this.action.executeHandler(this.context);
        expect(this.player.pullForKungFu).not.toHaveBeenCalled();
    });

    it('caps difficulty and preserves the context while marking success and failure before callbacks', function() {
        this.context.kfDude = this.dude;
        this.action.executeHandler(this.context);
        const args = this.player.pullForKungFu.calls.mostRecent().args;
        expect(args[0]).toBe(13);
        expect(args[1].pullingDude).toBe(this.dude);
        expect(args[1].source).toBe(this.card);
        expect(args[2]).toBe(this.context);
        this.context.pull = {pulledValue: 4};
        args[1].successHandler(this.context);
        expect(this.context.pull.isSuccessful).toBe(true);
        expect(this.success).toHaveBeenCalledWith(this.context);
        args[1].failHandler(this.context);
        expect(this.context.pull.isSuccessful).toBe(false);
        expect(this.fail).toHaveBeenCalledWith(this.context);
        this.dude.value = null;
        this.action.executeHandler(this.context);
        expect(this.context.difficulty).toBeNull();
    });

    it('selects the sole eligible performer and keeps chosen performer options until explicitly reset', function() {
        this.game.getAvailableKfDudes.and.returnValue([this.dude]);
        expect(this.action.resolveTargets(this.context)).toEqual([]);
        expect(this.context.kfDude).toBe(this.dude);
        expect(this.game.promptForSelect).not.toHaveBeenCalled();
        this.action.options.kfDude = this.dude;
        this.action.resetKfOptions();
        expect(this.action.options.kfDude).toBeNull();
        expect(this.context.kfDude).toBe(this.dude);
    });

    it('retains performer selection cancellation on the same ability', function() {
        const other = {};
        this.game.getAvailableKfDudes.and.returnValue([this.dude, other]);
        this.action.resolveTargets(this.context);
        const prompt = this.game.promptForSelect.calls.mostRecent().args[1];
        expect(prompt.context).toBe(this.context);
        expect(prompt.onSelect(this.player, this.dude)).toBe(true);
        expect(this.context.kfDude).toBe(this.dude);
        prompt.onCancel();
        expect(this.context.ability.cancelled).toBe(true);
    });

    it('increments the combo and retains the legacy unscripted-card pull identity', function() {
        this.context.kfDude = this.dude;
        this.action.performCombo(this.context);
        const combo = this.game.promptForYesNo.calls.mostRecent().args[1];
        expect(combo.title).toBe('Do you want to combo (1)?');
        combo.onYes(this.player);
        const card = {abilities: {actions: []}, isScripted: () => false};
        const select = this.game.promptForSelect.calls.mostRecent().args[1];
        select.onSelect(this.player, card);
        expect(this.context.comboNumber).toBe(1);
        expect(this.player.moveCard).toHaveBeenCalledWith(card, 'being played');
        expect(this.player.unscriptedCardPlayed).toBe(card);
        expect(this.player.unscriptedPull.pullingDude).toBe(card);
    });
});
