import {spiedGame, spiedPlayer, spiedCard, spiedDude, player as playerFixture} from '../../helpers/fixtures.js';
import {spyObject, type SpyMethods, type WithSpies} from '../../helpers/spies.js';
import {defined} from '../../helpers/assertions.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';
import type {PaymentContext} from '../../../server/game/types/paymentCosts.js';
import type {GhostRockPayment} from '../../../server/game/types/ghostRock.js';
import type {CardCostResolution} from '../../../server/game/types/cardCosts.js';
type PullCardCallback = NonNullable<Parameters<Player['pull']>[0]>;
type Context = PaymentContext & {game: Game; amount: number};
interface Fixture {
    game: WithSpies<Game, 'addMessage' | 'spendGhostRock' | 'transferGhostRock' | 'queueStep' | 'getAvailableKfDudes'>;
    player: WithSpies<Player, 'getReducedCost' | 'getSpendableGhostRock' | 'markUsedReducers' | 'addCostReducer' | 'getOpponent' | 'isCardInPlayableLocation' | 'canPlay' | 'getCostReduction' | 'pull'>;
    controller: WithSpies<Player, 'moveCard'>;
    source: WithSpies<DrawCard, 'resetAbilities'>;
    context: Context;
    reducer: SpyMethods<'isExpired' | 'registerEvents' | 'markUnused' | 'unregisterEvents' | 'canReduce' | 'getAmount' | 'markUsed'>;
    paymentSource: SpyMethods<'modifyGhostRock'> & {ghostrock: number;
        name: string
    };
    payments: GhostRockPayment[];
    cost: ReturnType<typeof Costs.payReduceableGRCost>;
}
import Costs = require('../../../server/game/costs.js');

describe('Ghost-rock cost factories', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['addMessage', 'spendGhostRock', 'transferGhostRock', 'queueStep', 'getAvailableKfDudes']);
        this.player = spiedPlayer(['getReducedCost', 'getSpendableGhostRock', 'markUsedReducers', 'addCostReducer', 'getOpponent', 'isCardInPlayableLocation', 'canPlay', 'getCostReduction', 'pull']);
        this.controller = spiedPlayer(['moveCard']);
        this.source = spiedCard(['resetAbilities']);
        this.source.uuid = 'source';
        this.source.cost = 5;
        this.source.location = 'hand';
        this.source.controller = this.controller;
        this.context = {costs: {}, game: this.game, player: this.player, source: this.source, amount: 0};
        this.reducer = spyObject('reducer', ['isExpired', 'registerEvents', 'markUnused', 'unregisterEvents', 'canReduce', 'getAmount', 'markUsed']);
        this.paymentSource = ({...spyObject('payment', ['modifyGhostRock']), ghostrock: 5, name: 'Payment'});
        this.payments = [{source: this.paymentSource, amount: 3}];
        this.player.getReducedCost.and.returnValue(3);
        this.player.getSpendableGhostRock.and.returnValue(4);
        this.player.getCostReduction.and.returnValue(2);
        this.player.markUsedReducers.and.returnValue([this.reducer]);
        this.game.spendGhostRock.and.callFake((_params: unknown, callback?: (payments: GhostRockPayment[]) => unknown) => {
            if(callback) {
                callback(this.payments);
            }
        });
        this.cost = Costs.payReduceableGRCost('play', true);
    });

    it('checks reduced cost against spendable resources with the original context', function(this: Fixture) {
        expect(this.cost.canPay(this.context)).toBe(true);
        expect(this.player.getReducedCost).toHaveBeenCalledWith('play', this.source, this.context);
        expect(this.player.getSpendableGhostRock).toHaveBeenCalledWith({playingType: 'play', context: this.context});
        this.player.getSpendableGhostRock.and.returnValue(2);
        expect(this.cost.canPay(this.context)).toBe(false);
    });

    it('bypasses payment and reducers for an upgrade', function(this: Fixture) {
        this.context.cardToUpgrade = {};
        expect(this.cost.canPay(this.context)).toBe(true);
        this.cost.pay(this.context);
        expect(this.game.spendGhostRock).not.toHaveBeenCalled();
        expect(this.player.markUsedReducers).not.toHaveBeenCalled();
    });

    it('records the exact payment sources and reducers by source card', function(this: Fixture) {
        this.cost.pay(this.context);
        expect(this.context.costs.ghostrock).toBe(3);
        expect(defined(this.context.usedGRSources).source).toBe(this.payments);
        expect(defined(this.context.usedReducers).source).toEqual([this.reducer]);
        expect(this.game.spendGhostRock).toHaveBeenCalledWith({amount: 3, player: this.player, playingType: 'play', context: this.context}, jasmine.any(Function));
    });

    it('preserves the signed reduction message', function(this: Fixture) {
        this.cost.pay(this.context);
        expect(this.game.addMessage).toHaveBeenCalledWith('{0} pays {1} GR to {2} {3} {4}', this.player, 3, 'play', this.source, '(reduced by -2)');
    });

    it('restores an expired reducer and refunds the original payment source', function(this: Fixture) {
        this.reducer.isExpired.and.returnValue(true);
        this.cost.pay(this.context);
        defined(this.cost.unpay).call(this.cost, this.context);
        expect(this.player.addCostReducer).toHaveBeenCalledWith(this.reducer);
        expect(this.reducer.registerEvents).toHaveBeenCalled();
        expect(this.reducer.markUnused).toHaveBeenCalled();
        expect(this.paymentSource.modifyGhostRock).toHaveBeenCalledWith(3);
        expect(defined(this.context.usedGRSources).source).toBeUndefined();
        expect(defined(this.context.usedReducers).source).toBeUndefined();
    });

    it('marks an active reducer unused without registering it twice', function(this: Fixture) {
        this.cost.pay(this.context);
        defined(this.cost.unpay).call(this.cost, this.context);
        expect(this.player.addCostReducer).not.toHaveBeenCalled();
        expect(this.reducer.registerEvents).not.toHaveBeenCalled();
        expect(this.reducer.markUnused).toHaveBeenCalled();
    });

    it('uses a separate minimum for eligibility and the calculated amount for payment', function(this: Fixture) {
        const cost = Costs.payGhostRock<Context>(context => context.amount, false, () => 2);
        this.context.amount = 6;
        expect(cost.canPay(this.context)).toBe(true);
        cost.pay(this.context);
        expect(this.context.grCost).toBe(6);
        expect(this.game.spendGhostRock.calls.mostRecent().args[0].amount).toBe(6);
        defined(cost.unpay).call(cost, this.context);
        expect(this.paymentSource.modifyGhostRock).toHaveBeenCalledWith(3);
    });

    it('rejects a nonnumeric cost and uses the amount when no minimum is supplied', function(this: Fixture) {
        expect(Costs.payGhostRock(NaN).canPay(this.context)).toBe(false);
        expect(Costs.payGhostRock(5).canPay(this.context)).toBe(false);
        expect(Costs.payGhostRock(4).canPay(this.context)).toBe(true);
    });

    it('reverses an opponent transfer when refunded', function(this: Fixture) {
        const opponent = playerFixture();
        opponent.ghostrock = 0;
        this.player.getOpponent.and.returnValue(opponent);
        const cost = Costs.payGhostRock(2, true);
        cost.pay(this.context);
        defined(cost.unpay).call(cost, this.context);
        expect(this.game.transferGhostRock.calls.allArgs()).toEqual([[{from: this.player, to: opponent, amount: 2}], [{from: opponent, to: this.player, amount: 2}]]);
    });

    it('queues the reduced variable-cost prompt and preserves its shared result', function(this: Fixture) {
        const cost = Costs.payXGhostRock(() => 1, () => 9);
        const result: CardCostResolution = {resolved: false};
        expect(defined(cost.resolve).call(cost, this.context, result)).toBe(result);
        expect(result).toEqual({resolved: true, value: true});
        const prompt = this.game.queueStep.calls.mostRecent().args[0];
        expect(prompt.min).toBe(1);
        expect(prompt.max).toBe(6);
        expect(prompt.context).toBe(this.context);
        expect(prompt.reduction).toBe(2);
    });

    it('uses the selected opponent for variable-cost eligibility and payment', function(this: Fixture) {
        const opponent = spiedPlayer(['getSpendableGhostRock']);
        opponent.getSpendableGhostRock.and.returnValue(1);
        const cost = Costs.payXGhostRock(() => 4, () => 8, 'play', () => opponent);
        expect(cost.canPay(this.context)).toBe(false);
        this.context.grCost = 1;
        cost.pay(this.context);
        expect(this.game.spendGhostRock).toHaveBeenCalledWith({player: opponent, amount: 1, playingType: 'play', context: this.context});
        expect(this.player.markUsedReducers).toHaveBeenCalledWith('play', this.source, this.context);
    });

    it('moves an action into its resolution pile and restores the original pile on refund', function(this: Fixture) {
        const cost = Costs.expendAction();
        this.player.isCardInPlayableLocation.and.returnValue(true);
        this.player.canPlay.and.returnValue(true);
        expect(cost.canPay(this.context)).toBe(true);
        cost.pay(this.context);
        expect(this.controller.moveCard).toHaveBeenCalledWith(this.source, 'being played');
        defined(cost.unpay).call(cost, this.context);
        expect(this.controller.moveCard).toHaveBeenCalledWith(this.source, 'hand', {raiseEvents: false});
        expect(this.source.resetAbilities).toHaveBeenCalled();
    });

    it('checks combo location rules and retains the deferred kung-fu boot marker', function(this: Fixture) {
        this.context.comboNumber = 2;
        Costs.expendAction().canPay(this.context);
        expect(this.player.isCardInPlayableLocation).toHaveBeenCalledWith(this.source, 'combo');
        this.game.getAvailableKfDudes.and.returnValue([spiedDude([])]);
        const cost = Costs.bootKfDude();
        expect(cost.canPay(this.context)).toBe(true);
        cost.pay(this.context);
        expect(this.context.costs.bootKfDude).toBe(true);
        this.context.kfDude = {booted: true};
        expect(cost.canPay(this.context)).toBe(false);
    });

    it('retains the pulled card, value and suit without inventing a pull bonus', function(this: Fixture) {
        const card = spiedCard([]);
        this.player.pull.and.callFake((handler: PullCardCallback, keep: boolean) => {
            expect(keep).toBe(true); handler(card, 8, 'S');
        });
        Costs.pull().pay(this.context);
        expect(this.context.pull).toEqual({pulledCard: card, pulledValue: 8, pulledSuit: 'S'});
    });
});
