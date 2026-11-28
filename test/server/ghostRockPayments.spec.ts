import type {GhostRockSpend, GhostRockHolder} from '../../server/game/types/ghostRock.js';
import type {SpyMethods} from '../helpers/spies.js';
interface Fixture {
    first: GhostRockSource; second: GhostRockSource; sources: GhostRockSource[];
    player: SpyMethods<'getSpendableGhostRockSources'>;
    game: SpyMethods<'promptWithMenu'>; callback: jasmine.Spy;
    params: GhostRockSpend<SpyMethods<'getSpendableGhostRockSources'>>;
}
import GhostRockSource = require('../../server/game/GhostRockSource');
import ChooseAmounts = require('../../server/game/gamesteps/ChooseGRSourceAmounts');

function holder(amount: number, type: string, label: string): GhostRockHolder {
    return {ghostrock: amount, name: label, title: label, getGameElementType: () => type, modifyGhostRock(change: number) {
        this.ghostrock += change;
    }};
}

describe('Ghost-rock payment sources', function(this: Fixture) {
    it('reads live amounts and labels stash and card sources', function(this: Fixture) {
        const stash = holder(4, 'player', 'Alice');
        const source = new GhostRockSource(stash);
        expect(source.name).toBe('Alice\'s stash');
        source.modifyGhostRock(-2);
        expect(source.ghostrock).toBe(2);
        expect(stash.ghostrock).toBe(2);
        expect(new GhostRockSource(holder(3, 'card', 'Deed')).name).toBe('Deed');
    });

    it('passes the original spending parameters to the source restriction', function(this: Fixture) {
        const restriction = jasmine.createSpy('restriction').and.returnValue(false);
        const source = new GhostRockSource(holder(3, 'card', 'Deed'), restriction);
        const params = {amount: 2, player: {}};
        expect(source.allowSpendingFor(params)).toBe(false);
        expect(restriction).toHaveBeenCalledWith(params);
    });
});

describe('Ghost-rock source allocation', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.first = new GhostRockSource(holder(3, 'card', 'Deed'));
        this.second = new GhostRockSource(holder(5, 'player', 'Alice'));
        this.sources = [this.first, this.second];
        this.player = {getSpendableGhostRockSources: jasmine.createSpy('sources').and.returnValue(this.sources)};
        this.game = jasmine.createSpyObj('game', ['promptWithMenu']);
        this.callback = jasmine.createSpy('callback');
        this.params = {amount: 4, player: this.player};
    });

    it('offers the legal descending split, pays the rest automatically, and records refundable amounts', function(this: Fixture) {
        const step = new ChooseAmounts(this.game, this.params, this.callback);
        expect(this.player.getSpendableGhostRockSources).toHaveBeenCalledWith(this.params);
        expect(step.continue()).toBe(false);
        const prompt = this.game.promptWithMenu.calls.mostRecent().args[2];
        expect(prompt.activePrompt.menuTitle).toBe('Select amount from Deed');
        expect(prompt.activePrompt.buttons.map((button: {arg: number}) => button.arg)).toEqual([3, 2, 1, 0]);
        expect(step.payGhostRock(this.player, 1)).toBe(true);
        step.continue();
        expect(this.first.ghostrock).toBe(2);
        expect(this.second.ghostrock).toBe(2);
        expect(this.callback).toHaveBeenCalledWith([{source: this.first, amount: 1}, {source: this.second, amount: 3}]);
        expect(this.callback.calls.mostRecent().args[0]).toBe(step.usedSources);
        for(const payment of step.usedSources) {
            payment.source.modifyGhostRock(payment.amount);
        }
        expect(this.first.ghostrock).toBe(3);
        expect(this.second.ghostrock).toBe(5);
    });

    it('forces the only possible split without prompting', function(this: Fixture) {
        this.params.amount = 8;
        const step = new ChooseAmounts(this.game, this.params, this.callback);
        step.continue();
        expect(this.game.promptWithMenu).not.toHaveBeenCalled();
        expect(this.callback).toHaveBeenCalledWith([{source: this.first, amount: 3}, {source: this.second, amount: 5}]);
    });

    it('retains the existing zero-payment early return without invoking the callback', function(this: Fixture) {
        this.params.amount = 0;
        const step = new ChooseAmounts(this.game, this.params, this.callback);
        expect(step.continue()).toBeUndefined();
        expect(this.sources.length).toBe(2);
        expect(this.callback).not.toHaveBeenCalled();
        expect(this.game.promptWithMenu).not.toHaveBeenCalled();
    });

    it('retains the existing empty split prompt when called with insufficient sources', function(this: Fixture) {
        this.params.amount = 9;
        const step = new ChooseAmounts(this.game, this.params, this.callback);
        step.continue();
        expect(step.remainingAmount).toBe(9);
        expect(this.callback).not.toHaveBeenCalled();
        expect(step.usedSources.length).toBe(0);
        expect(this.game.promptWithMenu.calls.mostRecent().args[2].activePrompt.buttons).toEqual([]);
    });
});
