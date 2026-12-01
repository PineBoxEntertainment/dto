import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {QueuedStep} from '../../server/game/types/pipeline.js';
import type {MovementOptions} from '../../server/game/types/movementActions.js';
import type {ShootoutJob, ShootoutOptions} from '../../server/game/types/shootouts.js';
import type {StandardPlayContext} from '../../server/game/types/standardPlay.js';
import {game as gameFixture, player as playerFixture} from '../helpers/fixtures.js';
import {spyMethods, spyObject, type WithSpies} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import {actionContext} from '../helpers/actionContext.js';

import Event = require('../../server/game/event.js');
import OutfitCard = require('../../server/game/outfitcard.js');
import Shootout = require('../../server/game/gamesteps/shootout.js');

function job(card: DrawCard, context?: StandardPlayContext) {
    return {...spyObject('job', ['unpayCosts', 'setResult', 'reset']), card, context,
        posseCondition: () => true} satisfies ShootoutJob;
}
function runStep(step: QueuedStep) {
    return (typeof step === 'function' ? step() : step).continue();
}
import GameActions = require('../../server/game/GameActions/index.js');
type RankedPlayer = Player & {rank: number; cardsInPlay: DudeCard[]};
interface Fixture {
    game: WithSpies<Game, 'raiseEvent' | 'addMessage' | 'addAlert' | 'queueStep' | 'endShootout' | 'resolveGameAction' | 'resolveTiebreaker'>;
    players: [RankedPlayer, RankedPlayer];
    leader: RankedPlayer;
    opponent: RankedPlayer;
    makeShootout(options?: ShootoutOptions): Shootout;
}
import DudeCard = require('../../server/game/dudecard.js');
import {ShootoutStatuses} from '../../server/game/Constants/index.js';

describe('Shootout orchestration compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spyMethods(gameFixture(), ['raiseEvent', 'addMessage', 'addAlert', 'queueStep', 'endShootout', 'resolveGameAction', 'resolveTiebreaker']);
        const makePlayer = (name: string): RankedPlayer => {
            const player = Object.assign(playerFixture(this.game, name), {rank: 5});
            player.outfit = new OutfitCard(player, {type_code: 'outfit'});
            player.getTotalRank = () => player.rank;
            const cardsInPlay = [new DudeCard(player, {type_code: 'dude', shooter: 'Stud', bullets: 2})];
            const ranked = Object.assign(player, {cardsInPlay});
            this.game.playersAndSpectators[name] = ranked;
            return ranked;
        };
        this.players = [makePlayer('leader'), makePlayer('opponent')];
        this.game.currentPhase = 'shootout';
        this.leader = this.players[0];
        this.opponent = this.players[1];
        this.makeShootout = (options = {}) => {
            const shootout = new Shootout(this.game, 'high noon', this.leader.cardsInPlay[0],
                this.opponent.cardsInPlay[0], Object.assign({isSimulation: true}, options));
            this.game.shootout = shootout;
            shootout.leaderPosse.addToPosse(this.leader.cardsInPlay[0]);
            if(shootout.opposingPosse) {
                shootout.opposingPosse.addToPosse(this.opponent.cardsInPlay[0]);
            }
            return shootout;
        };
    });

    it('keeps the undefined non-job flag and charges rank difference plus loser modifier', function(this: Fixture) {
        const shootout = this.makeShootout();
        expect(shootout.isJob()).toBeUndefined();
        this.leader.rank = 8;
        shootout.loserCasualtiesMod = 2;
        shootout.determineWinner();
        expect(shootout.winner).toBe(this.leader);
        expect(shootout.loser).toBe(this.opponent);
        expect(this.opponent.casualties).toBe(5);
        expect(this.leader.casualties).toBe(0);
        expect(shootout.shootoutLoseWinOrder).toEqual(['opponent', 'leader']);
    });

    it('keeps an exact tie at one casualty each without applying the loser modifier', function(this: Fixture) {
        const shootout = this.makeShootout();
        shootout.loserCasualtiesMod = 3;
        this.game.resolveTiebreaker.and.returnValue({decision: 'exact tie'});
        shootout.determineWinner();
        expect(shootout.winner).toBeNull();
        expect(shootout.loser).toBeNull();
        expect(this.players.map(player => player.casualties)).toEqual([1, 1]);
        expect(shootout.shootoutLoseWinOrder).toEqual(['leader', 'opponent']);
    });

    it('uses the tiebreak winner while adding the modifier only to the loser', function(this: Fixture) {
        const shootout = this.makeShootout();
        shootout.loserCasualtiesMod = 2;
        this.game.resolveTiebreaker.and.returnValue({decision: 'tiebreaker', winner: this.leader, loser: this.opponent});
        shootout.determineWinner();
        expect(shootout.winner).toBe(this.leader);
        expect(this.players.map(player => player.casualties)).toEqual([1, 3]);
        expect(shootout.shootoutLoseWinOrder).toEqual(['opponent', 'leader']);
    });

    it('resets casualties and restores persistent rank modifiers for both players', function(this: Fixture) {
        const shootout = this.makeShootout();
        this.players.forEach(player => {
            player.casualties = 4;
            player.rankModifier = 7;
            player.persistentRankModifier = -2;
        });
        shootout.resetModifiers();
        expect(this.players.map(player => player.casualties)).toEqual([0, 0]);
        expect(this.players.map(player => player.rankModifier)).toEqual([-2, -2]);
    });

    it('records an unopposed job as successful and gives an empty leader posse failure priority', function(this: Fixture) {
        const shootout = this.makeShootout({isJob: true});
        shootout.recordJobStatus();
        expect(shootout.jobSuccessful).toBe(true);
        shootout.leaderPosse.removeFromPosse(this.leader.cardsInPlay[0]);
        shootout.recordJobStatus();
        expect(shootout.jobSuccessful).toBe(false);
    });

    it('refunds a cancelled job on its original context before result/reset and deferred cleanup', function(this: Fixture) {
        const context = actionContext(this.game, this.leader);
        const currentJob = job(this.leader.cardsInPlay[0], context);
        const shootout = this.makeShootout({isJob: true, jobAbility: currentJob});
        const order: string[] = [];
        currentJob.unpayCosts.and.callFake(() => order.push('refund'));
        currentJob.setResult.and.callFake(() => order.push('result'));
        currentJob.reset.and.callFake(() => order.push('reset'));
        shootout.cancelled = true;
        const steps: QueuedStep[] = [];
        spyOn(shootout, 'queueStep').and.callFake((step: QueuedStep) => steps.push(step));
        shootout.endPhase(true);
        expect(currentJob.unpayCosts).toHaveBeenCalledWith(context);
        expect(currentJob.setResult).toHaveBeenCalledWith(null, shootout);
        expect(order).toEqual(['refund', 'result', 'reset']);
        expect(this.game.currentPhase).toBe('high noon');
        expect(this.leader.phase).toBe('high noon');
        expect(this.leader.cardsInPlay[0].shootoutStatus).toBe(ShootoutStatuses.None);
        expect(this.game.endShootout).not.toHaveBeenCalled();
        runStep(steps[0]);
        expect(this.game.endShootout).toHaveBeenCalledWith(true);
    });

    it('returns eligible job leaders home through the deferred return event', function(this: Fixture) {
        const currentJob = job(this.leader.cardsInPlay[0]);
        const shootout = this.makeShootout({isJob: true, jobAbility: currentJob});
        const dude = this.leader.cardsInPlay[0];
        const doesNotReturn = spyOn(dude, 'doesNotReturnAfterJob').and.returnValue(false);
        const sendHome = spyOn(shootout, 'sendHome');
        shootout.jobSuccessful = true;
        shootout.endPhase();
        const eventCall = this.game.raiseEvent.calls.allArgs().find(args => args[0] === 'onDudesReturnAfterJob');
        expect(shootout.sendHome).not.toHaveBeenCalled();
        expect(currentJob.setResult).toHaveBeenCalledWith(true, shootout);
        eventCall[2](eventCall[1]);
        expect(shootout.sendHome).toHaveBeenCalledWith(dude, {game: this.game, player: this.leader},
            {isCardEffect: false, isAfterJob: true});
        sendHome.calls.reset();
        doesNotReturn.and.returnValue(true);
        eventCall[2](eventCall[1]);
        expect(shootout.sendHome).not.toHaveBeenCalled();
    });

    it('mutates the supplied send-home options and defers its completion callback', function(this: Fixture) {
        const shootout = this.makeShootout();
        const options: MovementOptions = {isCardEffect: false};
        const context = {game: this.game, player: this.leader};
        const callback = jasmine.createSpy('completion');
        let deferred: (() => unknown) | undefined;
        const result = new Event('send home', {});
        spyOn(result, 'thenExecute').and.callFake((handler: (event: Event) => unknown) => {
            deferred = () => handler(result); return result;
        });
        this.game.resolveGameAction.and.returnValue(result);
        expect(shootout.sendHome(this.leader.cardsInPlay[0], context, options, callback)).toBe(result);
        expect(options.fromPosse).toBe(true);
        const actionCall = this.game.resolveGameAction.calls.mostRecent().args as [ReturnType<typeof GameActions.sendHome>, typeof context];
        expect(actionCall[1]).toBe(context);
        expect(actionCall[0].createEvent(context).options).toBe(options);
        expect(callback).not.toHaveBeenCalled();
        defined(deferred)();
        expect(callback).toHaveBeenCalledTimes(1);
    });

    it('schedules a round increment and advances the first remaining step before another round', function(this: Fixture) {
        const shootout = this.makeShootout();
        const steps: QueuedStep[] = [];
        spyOn(shootout, 'queueStep').and.callFake((step: QueuedStep) => steps.push(step));
        spyOn(shootout, 'resetForTheRound');
        shootout.beginShootoutRound();
        expect(shootout.round).toBe(1);
        expect(shootout.remainingSteps.length).toBe(8);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onShootoutRoundStarted');
        expect(runStep(steps[0])).toBe(false);
        expect(shootout.remainingSteps.length).toBe(7);
        expect(shootout.resetForTheRound).not.toHaveBeenCalled();
        runStep(steps[2]);
        expect(shootout.resetForTheRound).toHaveBeenCalledTimes(1);
    });
});
