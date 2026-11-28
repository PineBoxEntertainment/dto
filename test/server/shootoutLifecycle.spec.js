const Shootout = require('../../server/game/gamesteps/shootout.js');
const DudeCard = require('../../server/game/dudecard.js');
const {ShootoutStatuses} = require('../../server/game/Constants/index.js');

describe('Shootout orchestration compatibility', function() {
    beforeEach(function() {
        this.game = jasmine.createSpyObj('game', ['on', 'removeListener', 'raiseEvent', 'addMessage',
            'addAlert', 'queueStep', 'endShootout', 'resolveGameAction', 'resolveTiebreaker']);
        this.players = ['leader', 'opponent'].map(name => {
            const player = {name, game: this.game, outfit: {uuid: name + '-home'}, cardsInPlay: [],
                rank: 5, casualties: 0, rankModifier: 0, persistentRankModifier: 0};
            player.equals = other => player === other;
            player.findCardInPlayByUuid = uuid => player.cardsInPlay.find(card => card.uuid === uuid);
            player.getTotalRank = () => player.rank;
            player.modifyCasualties = amount => player.casualties += amount;
            player.bulletBonusesAreSwitched = () => false;
            player.onlyShooterContributes = () => false;
            player.cardsInPlay = [new DudeCard(player, {type_code: 'dude', shooter: 'Stud', bullets: 2})];
            return player;
        });
        this.game.getPlayers = () => this.players;
        this.game.getPlayerByName = name => this.players.find(player => player.name === name);
        this.game.currentPhase = 'shootout';
        this.leader = this.players[0];
        this.opponent = this.players[1];
        this.makeShootout = options => {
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

    it('keeps the undefined non-job flag and charges rank difference plus loser modifier', function() {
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

    it('keeps an exact tie at one casualty each without applying the loser modifier', function() {
        const shootout = this.makeShootout();
        shootout.loserCasualtiesMod = 3;
        this.game.resolveTiebreaker.and.returnValue({decision: 'exact tie'});
        shootout.determineWinner();
        expect(shootout.winner).toBeNull();
        expect(shootout.loser).toBeNull();
        expect(this.players.map(player => player.casualties)).toEqual([1, 1]);
        expect(shootout.shootoutLoseWinOrder).toEqual(['leader', 'opponent']);
    });

    it('uses the tiebreak winner while adding the modifier only to the loser', function() {
        const shootout = this.makeShootout();
        shootout.loserCasualtiesMod = 2;
        this.game.resolveTiebreaker.and.returnValue({decision: 'tiebreaker', winner: this.leader, loser: this.opponent});
        shootout.determineWinner();
        expect(shootout.winner).toBe(this.leader);
        expect(this.players.map(player => player.casualties)).toEqual([1, 3]);
        expect(shootout.shootoutLoseWinOrder).toEqual(['opponent', 'leader']);
    });

    it('resets casualties and restores persistent rank modifiers for both players', function() {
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

    it('records an unopposed job as successful and gives an empty leader posse failure priority', function() {
        const shootout = this.makeShootout({isJob: true});
        shootout.recordJobStatus();
        expect(shootout.jobSuccessful).toBe(true);
        shootout.leaderPosse.removeFromPosse(this.leader.cardsInPlay[0]);
        shootout.recordJobStatus();
        expect(shootout.jobSuccessful).toBe(false);
    });

    it('refunds a cancelled job on its original context before result/reset and deferred cleanup', function() {
        const context = {game: this.game, player: this.leader};
        const job = jasmine.createSpyObj('job', ['unpayCosts', 'setResult', 'reset']);
        job.context = context;
        const shootout = this.makeShootout({isJob: true, jobAbility: job});
        const order = [];
        job.unpayCosts.and.callFake(() => order.push('refund'));
        job.setResult.and.callFake(() => order.push('result'));
        job.reset.and.callFake(() => order.push('reset'));
        shootout.cancelled = true;
        const steps = [];
        spyOn(shootout, 'queueStep').and.callFake(step => steps.push(step));
        shootout.endPhase(true);
        expect(job.unpayCosts).toHaveBeenCalledWith(context);
        expect(job.setResult).toHaveBeenCalledWith(null, shootout);
        expect(order).toEqual(['refund', 'result', 'reset']);
        expect(this.game.currentPhase).toBe('high noon');
        expect(this.leader.phase).toBe('high noon');
        expect(this.leader.cardsInPlay[0].shootoutStatus).toBe(ShootoutStatuses.None);
        expect(this.game.endShootout).not.toHaveBeenCalled();
        steps[0].continue();
        expect(this.game.endShootout).toHaveBeenCalledWith(true);
    });

    it('returns eligible job leaders home through the deferred return event', function() {
        const job = jasmine.createSpyObj('job', ['unpayCosts', 'setResult', 'reset']);
        const shootout = this.makeShootout({isJob: true, jobAbility: job});
        const dude = this.leader.cardsInPlay[0];
        spyOn(dude, 'doesNotReturnAfterJob').and.returnValue(false);
        spyOn(shootout, 'sendHome');
        shootout.jobSuccessful = true;
        shootout.endPhase();
        const eventCall = this.game.raiseEvent.calls.allArgs().find(args => args[0] === 'onDudesReturnAfterJob');
        expect(shootout.sendHome).not.toHaveBeenCalled();
        expect(job.setResult).toHaveBeenCalledWith(true, shootout);
        eventCall[2](eventCall[1]);
        expect(shootout.sendHome).toHaveBeenCalledWith(dude, {game: this.game, player: this.leader},
            {isCardEffect: false, isAfterJob: true});
        shootout.sendHome.calls.reset();
        dude.doesNotReturnAfterJob.and.returnValue(true);
        eventCall[2](eventCall[1]);
        expect(shootout.sendHome).not.toHaveBeenCalled();
    });

    it('mutates the supplied send-home options and defers its completion callback', function() {
        const shootout = this.makeShootout();
        const options = {isCardEffect: false};
        const context = {game: this.game, player: this.leader};
        const callback = jasmine.createSpy('completion');
        let deferred;
        const result = {};
        this.game.resolveGameAction.and.returnValue({thenExecute: handler => {
            deferred = handler;
            return result;
        }});
        expect(shootout.sendHome(this.leader.cardsInPlay[0], context, options, callback)).toBe(result);
        expect(options.fromPosse).toBe(true);
        const actionCall = this.game.resolveGameAction.calls.mostRecent().args;
        expect(actionCall[1]).toBe(context);
        expect(actionCall[0].createEvent(context).options).toBe(options);
        expect(callback).not.toHaveBeenCalled();
        deferred();
        expect(callback).toHaveBeenCalledTimes(1);
    });

    it('schedules a round increment and advances the first remaining step before another round', function() {
        const shootout = this.makeShootout();
        const steps = [];
        spyOn(shootout, 'queueStep').and.callFake(step => steps.push(step));
        spyOn(shootout, 'resetForTheRound');
        shootout.beginShootoutRound();
        expect(shootout.round).toBe(1);
        expect(shootout.remainingSteps.length).toBe(8);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onShootoutRoundStarted');
        expect(steps[0].continue()).toBe(false);
        expect(shootout.remainingSteps.length).toBe(7);
        expect(shootout.resetForTheRound).not.toHaveBeenCalled();
        steps[2].continue();
        expect(shootout.resetForTheRound).toHaveBeenCalledTimes(1);
    });
});
