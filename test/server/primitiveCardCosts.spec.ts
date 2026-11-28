import {spiedDude, spiedPlayer, spiedGame} from '../helpers/fixtures.js';
import type DudeCard from '../../server/game/dudecard.js';
import type Player from '../../server/game/player.js';
import type Game from '../../server/game/game.js';
import type {WithSpies} from '../helpers/spies.js';
import type {CardCostContext} from '../../server/game/types/cardCosts.js';
import type {AbilityGameAction} from '../../server/game/types/abilityDefinitions.js';
interface Fixture {
    card: WithSpies<DudeCard, 'allowGameAction' | 'canBeAced' | 'getType' | 'modifyToken' | 'increaseBounty' | 'decreaseBounty'>;
    player: WithSpies<Player, 'aceCards' | 'discardCards' | 'canPutIntoPlay' | 'putIntoPlay'>;
    game: WithSpies<Game, 'resolveGameAction'>;
    context: CardCostContext;
}
import Boot = require('../../server/game/costs/BootCost');
import Ace = require('../../server/game/costs/AceCost');
import Discard = require('../../server/game/costs/DiscardFromPlayCost');
import Token = require('../../server/game/costs/DiscardTokenCost');
import Raise = require('../../server/game/costs/RaiseBountyCost');
import Lower = require('../../server/game/costs/LowerBountyCost');
import Put = require('../../server/game/costs/PutIntoPlayCost');
import Remove = require('../../server/game/costs/RemoveFromGameCost');

describe('Primitive card costs', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.card = spiedDude(['allowGameAction', 'canBeAced', 'getType', 'modifyToken', 'increaseBounty', 'decreaseBounty']);
        this.card.location = 'play area';
        this.card.booted = false;
        this.card.tokens = {bounty: 2};
        this.card.getType.and.returnValue('dude');
        this.card.allowGameAction.and.returnValue(true);
        this.player = spiedPlayer(['aceCards', 'discardCards', 'canPutIntoPlay', 'putIntoPlay']);
        this.game = spiedGame(['resolveGameAction']);
        this.game.resolveGameAction.and.callFake((action: AbilityGameAction<CardCostContext>, context: CardCostContext) => {
            const event = action.createEvent(context);
            event.executeHandler();
            return event;
        });
        this.context = {game: this.game, player: this.player, source: this.card, addCost: jasmine.createSpy('addCost'), getCostValuesFor: () => [], saveCostCardsInfo: () => {}};
    });

    it('checks native boot eligibility with the same missing context/options', function(this: Fixture) {
        expect(new Boot(true).isEligible(this.card)).toBe(true);
        expect(this.card.allowGameAction).toHaveBeenCalledWith('boot', undefined, undefined);
        expect(new Boot(true).name).toBe('bootLeader');
    });

    it('pays and reverses booting through simultaneous actions', function(this: Fixture) {
        const cost = new Boot();
        cost.pay([this.card], this.context);
        expect(this.card.booted).toBe(true);
        cost.unpay([this.card], this.context);
        expect(this.card.booted).toBe(false);
        expect(this.game.resolveGameAction.calls.count()).toBe(2);
    });

    it('retains a null child when booting is forbidden', function(this: Fixture) {
        this.card.allowGameAction.and.returnValue(false);
        new Boot().pay([this.card], this.context);
        const action = this.game.resolveGameAction.calls.mostRecent().args[0];
        const event = action.createEvent(this.context);
        if(!('childEvents' in event) || !Array.isArray(event.childEvents)) {
            throw new Error('Expected simultaneous event children');
        }
        expect(event.childEvents.length).toBe(1);
        expect(event.childEvents[0].constructor.name).toBe('NullEvent');
        expect(event.childEvents[0].resolved).toBe(false);
        expect(this.card.booted).toBe(false);
    });

    it('requires ace permission and pays through the original player batch', function(this: Fixture) {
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

    it('records snapshots before discarding from play', function(this: Fixture) {
        const order: string[] = [];
        this.context.saveCostCardsInfo = () => order.push('snapshot');
        this.player.discardCards.and.callFake(() => order.push('discard'));
        new Discard().pay([this.card], this.context);
        expect(order).toEqual(['snapshot', 'discard']);
    });

    it('rejects missing token counters and removes the requested amount', function(this: Fixture) {
        const cost = new Token('ghostrock', 2);
        expect(cost.isEligible(this.card)).toBe(false);
        this.card.tokens.ghostrock = 2;
        expect(cost.isEligible(this.card)).toBe(true);
        cost.pay([this.card]);
        expect(this.card.modifyToken).toHaveBeenCalledWith('ghostrock', -2);
    });

    it('uses the original bounty action defaults', function(this: Fixture) {
        new Raise().pay([this.card], this.context);
        expect(this.card.increaseBounty).toHaveBeenCalledWith(1, 999);
        new Lower().pay([this.card], this.context);
        expect(this.card.decreaseBounty).toHaveBeenCalledWith(1);
    });

    it('checks put-into-play eligibility and removes other cards through their owner', function(this: Fixture) {
        const put = new Put();
        expect(put.isEligible(this.card, this.context)).toBe(false);
        this.card.location = 'hand';
        this.player.canPutIntoPlay.and.returnValue(true);
        expect(put.isEligible(this.card, this.context)).toBe(true);
        put.pay([this.card], this.context);
        expect(this.player.putIntoPlay).toHaveBeenCalledWith(this.card);
        this.card.owner = spiedPlayer(['moveCard']);
        new Remove().pay([this.card]);
        expect(this.card.owner.moveCard).toHaveBeenCalledWith(this.card, 'out of game');
    });
});
