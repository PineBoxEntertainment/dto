const Boot = require('../../server/game/costs/BootCost');
const Ace = require('../../server/game/costs/AceCost');
const Discard = require('../../server/game/costs/DiscardFromPlayCost');
const Token = require('../../server/game/costs/DiscardTokenCost');
const Raise = require('../../server/game/costs/RaiseBountyCost');
const Lower = require('../../server/game/costs/LowerBountyCost');
const Put = require('../../server/game/costs/PutIntoPlayCost');
const Remove = require('../../server/game/costs/RemoveFromGameCost');

describe('Primitive card costs', function() {
    beforeEach(function() {
        this.card = jasmine.createSpyObj('card', ['allowGameAction', 'canBeAced', 'getType', 'modifyToken', 'increaseBounty', 'decreaseBounty']);
        this.card.location = 'play area';
        this.card.booted = false;
        this.card.bounty = 2;
        this.card.tokens = {};
        this.card.getType.and.returnValue('dude');
        this.card.allowGameAction.and.returnValue(true);
        this.player = jasmine.createSpyObj('player', ['aceCards', 'discardCards', 'canPutIntoPlay', 'putIntoPlay']);
        this.game = jasmine.createSpyObj('game', ['resolveGameAction']);
        this.game.resolveGameAction.and.callFake((action, context) => {
            const event = action.createEvent(context);
            event.executeHandler();
            return event;
        });
        this.context = {game: this.game, player: this.player, source: this.card};
    });

    it('checks native boot eligibility with the same missing context/options', function() {
        expect(new Boot(true).isEligible(this.card)).toBe(true);
        expect(this.card.allowGameAction).toHaveBeenCalledWith('boot', undefined, undefined);
        expect(new Boot(true).name).toBe('bootLeader');
    });

    it('pays and reverses booting through simultaneous actions', function() {
        const cost = new Boot();
        cost.pay([this.card], this.context);
        expect(this.card.booted).toBe(true);
        cost.unpay([this.card], this.context);
        expect(this.card.booted).toBe(false);
        expect(this.game.resolveGameAction.calls.count()).toBe(2);
    });

    it('retains a null child when booting is forbidden', function() {
        this.card.allowGameAction.and.returnValue(false);
        new Boot().pay([this.card], this.context);
        const action = this.game.resolveGameAction.calls.mostRecent().args[0];
        const event = action.createEvent(this.context);
        expect(event.childEvents.length).toBe(1);
        expect(event.childEvents[0].constructor.name).toBe('NullEvent');
        expect(event.childEvents[0].resolved).toBe(false);
        expect(this.card.booted).toBe(false);
    });

    it('requires ace permission and pays through the original player batch', function() {
        const cost = new Ace();
        this.card.canBeAced.and.returnValue(false);
        expect(cost.isEligible(this.card)).toBe(false);
        this.card.canBeAced.and.returnValue(true);
        expect(cost.isEligible(this.card)).toBe(true);
        this.card.location = 'dead pile';
        expect(cost.isEligible(this.card)).toBe(false);
        const cards = [this.card];
        cost.pay(cards, this.context);
        expect(this.player.aceCards).toHaveBeenCalledWith(cards);
    });

    it('records snapshots before discarding from play', function() {
        const order = [];
        this.context.saveCostCardsInfo = () => order.push('snapshot');
        this.player.discardCards.and.callFake(() => order.push('discard'));
        new Discard().pay([this.card], this.context);
        expect(order).toEqual(['snapshot', 'discard']);
    });

    it('rejects missing token counters and removes the requested amount', function() {
        const cost = new Token('ghostrock', 2);
        expect(cost.isEligible(this.card)).toBe(false);
        this.card.tokens.ghostrock = 2;
        expect(cost.isEligible(this.card)).toBe(true);
        cost.pay([this.card]);
        expect(this.card.modifyToken).toHaveBeenCalledWith('ghostrock', -2);
    });

    it('uses the original bounty action defaults', function() {
        new Raise().pay([this.card], this.context);
        expect(this.card.increaseBounty).toHaveBeenCalledWith(1, 999);
        new Lower().pay([this.card], this.context);
        expect(this.card.decreaseBounty).toHaveBeenCalledWith(1);
    });

    it('checks put-into-play eligibility and removes other cards through their owner', function() {
        const put = new Put();
        expect(put.isEligible(this.card, this.context)).toBe(false);
        this.card.location = 'hand';
        this.player.canPutIntoPlay.and.returnValue(true);
        expect(put.isEligible(this.card, this.context)).toBe(true);
        put.pay([this.card], this.context);
        expect(this.player.putIntoPlay).toHaveBeenCalledWith(this.card);
        this.card.owner = jasmine.createSpyObj('owner', ['moveCard']);
        new Remove().pay([this.card]);
        expect(this.card.owner.moveCard).toHaveBeenCalledWith(this.card, 'out of game');
    });
});
