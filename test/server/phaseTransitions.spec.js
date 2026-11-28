const Phase = require('../../server/game/gamesteps/phase.js');
const Phases = require('../../server/game/gamesteps/Phases.js');
const SetupPhase = require('../../server/game/gamesteps/setupphase.js');
const GamblingPhase = require('../../server/game/gamesteps/gamblingphase.js');
const UpkeepPhase = require('../../server/game/gamesteps/upkeepphase.js');
const SundownPhase = require('../../server/game/gamesteps/sundownphase.js');
const NightfallPhase = require('../../server/game/gamesteps/nightfallphase.js');

function player(name, stats = {}) {
    return Object.assign({name, cardsInPlay: [], phase: '', ghostrock: 4, rankModifier: 2, persistentRankModifier: 1,
        getTotalControl: () => 0, getTotalInfluence: () => 0, getTotalRank: () => 1,
        getSpendableGhostRock: () => 4, modifyGhostRock: jasmine.createSpy('modifyGhostRock'),
        receiveProduction: () => 3, unbootCard: jasmine.createSpy('unbootCard'),
        redrawToHandSize: jasmine.createSpy('redrawToHandSize'), drawCardsToHand: jasmine.createSpy('drawCardsToHand'),
        shuffleDrawDeck: jasmine.createSpy('shuffleDrawDeck'), setPrompt: () => {}, cancelPrompt: () => {}}, stats);
}
function game(players = []) {
    return {currentPhase: '', allCards: [], getPlayers: () => players, getPlayersInFirstPlayerOrder: () => players,
        getPlayerByName: name => players.find(p => p.name === name), isSolo: () => false, isPhaseSkipped: () => false,
        raiseEvent: jasmine.createSpy('raiseEvent'), addAlert: jasmine.createSpy('addAlert'), addMessage: jasmine.createSpy('addMessage'),
        setFirstPlayer: jasmine.createSpy('setFirstPlayer'), recordWinner: jasmine.createSpy('recordWinner'),
        queueStep: jasmine.createSpy('queueStep'), resolveTiebreaker: jasmine.createSpy('resolveTiebreaker'),
        gatherAllCards: jasmine.createSpy('gatherAllCards'), activatePersistentEffects: () => {}, checkWinCondition: () => {},
        endRound: () => {}, drawHands: () => {}, revealHands: () => {}, discardDrawHands: () => {}};
}
function subject(Class, g) {
    const phase = Object.create(Class.prototype); phase.game = g; return phase; 
}

describe('phase sequencing and round transitions', () => {
    it('stamps the phase before its start event and clears it before the final end event', () => {
        const p = player('one'); const g = game([p]); const phase = new Phase(g, 'upkeep'); const state = [];
        g.raiseEvent.and.callFake(name => state.push([name, g.currentPhase, p.phase]));
        phase.startPhase(); phase.endPhase();
        expect(state).toEqual([['onPhaseStarted', 'upkeep', 'upkeep'], ['onPhaseEnded', 'upkeep', 'upkeep'], ['onAtEndOfPhase', '', '']]);
        expect(g.addAlert).toHaveBeenCalledWith('phasestart', '{0} phase', 'upkeep');
    });
    it('runs queued work between start and end and preserves paused steps', () => {
        const g = game(); const phase = new Phase(g, 'nightfall'); const order = []; let ready = false;
        const step = {continue: () => {
            order.push(g.currentPhase); return ready;
        }};
        phase.initialise([step]); expect(phase.continue()).toBe(false); expect(phase.isComplete()).toBe(false);
        ready = true; expect(phase.continue()).toBe(true); expect(phase.isComplete()).toBe(true);
        expect(order).toEqual(['nightfall', 'nightfall']); expect(g.currentPhase).toBe('');
    });
    it('skips a phase without consuming or starting its pipeline', () => {
        const g = game(); g.isPhaseSkipped = () => true; const phase = new Phase(g, 'sundown');
        phase.initialise([]); expect(phase.continue()).toBe(true); expect(phase.pipeline.length).toBe(2);
        expect(g.raiseEvent).not.toHaveBeenCalled();
    });
    it('retains factory order, creates setup, and rejects an unknown phase', () => {
        expect(Phases.names()).toEqual(['gambling', 'upkeep', 'highnoon', 'sundown', 'nightfall']);
        const g = game(); for(const name of ['setup', ...Phases.names()]) {
            expect(Phases.createStep(name, g) instanceof Phase).toBe(true); 
        }
        expect(() => Phases.createStep('unknown', g)).toThrowError(TypeError);
    });
    it('prepares cards and announces setup data in the existing order', () => {
        const outfit = {getType: () => 'outfit', applyAnyLocationPersistentEffects: jasmine.createSpy('any outfit'), applyPersistentEffects: jasmine.createSpy('outfit')};
        const dude = {getType: () => 'dude', applyAnyLocationPersistentEffects: jasmine.createSpy('any dude'), applyPersistentEffects: jasmine.createSpy('dude')};
        const p = player('one', {outfit, startingPosse: 6, cardsInPlay: [dude]}); const g = game([p]); g.allCards = [outfit, dude];
        const phase = subject(SetupPhase, g); phase.announceOutfitAndLegend(); phase.prepareDecks(); phase.turnOnEffects(); phase.drawStartingPosse(); phase.announceSetupCards();
        expect(g.gatherAllCards).toHaveBeenCalled(); expect(g.raiseEvent).toHaveBeenCalledWith('onDecksPrepared');
        expect(outfit.applyPersistentEffects).toHaveBeenCalled(); expect(dude.applyPersistentEffects).not.toHaveBeenCalled();
        expect(dude.applyAnyLocationPersistentEffects).toHaveBeenCalled(); expect(p.drawCardsToHand).toHaveBeenCalledWith(6);
        expect(g.addMessage).toHaveBeenCalledWith('{0} has following starting dudes: {1}', p, [dude]);
    });
    it('queues setup shuffle, event and hand draw for each ready player', () => {
        const p = player('one', {handSize: 5}); const g = game([p]); const phase = subject(SetupPhase, g); const steps = [];
        phase.queueStep = step => steps.push(step); phase.startGame(); expect(p.readyToStart).toBe(true); expect(steps.length).toBe(3);
        steps.forEach(step => step.continue()); expect(p.shuffleDrawDeck).toHaveBeenCalled();
        expect(g.raiseEvent).toHaveBeenCalledWith('onSetupDrawDeckShuffled', {player: p}); expect(p.drawCardsToHand).toHaveBeenCalledWith(5);
    });
    it('antes once per player and records borrowing for empty spendable funds', () => {
        const first = player('first'); const second = player('second', {getSpendableGhostRock: () => 0}); const g = game([first, second]);
        const phase = subject(GamblingPhase, g); phase.lowballPot = 0; phase.ante();
        expect(phase.lowballPot).toBe(2); expect(first.modifyGhostRock).toHaveBeenCalledWith(-1); expect(second.modifyGhostRock).not.toHaveBeenCalled();
        expect(second.debtor).toBe(true); expect(g.raiseEvent).toHaveBeenCalledWith('onPlayersAntedForLowball', {gamblingPhase: phase});
    });
    it('selects the lower rank, repays borrowing and awards the lowball pot', () => {
        const first = player('first', {getTotalRank: () => 3}); const second = player('second', {getTotalRank: () => 1, debtor: true});
        const g = game([first, second]); const phase = subject(GamblingPhase, g); phase.lowballPot = 2; phase.determineWinner();
        expect(g.setFirstPlayer).toHaveBeenCalledWith(second); expect(second.modifyGhostRock).toHaveBeenCalledWith(1); expect(second.debtor).toBe(false);
        expect(g.raiseEvent).toHaveBeenCalledWith('onLowballWinnerDetermined', {winner: second});
    });
    it('retains tiebreaker wins and exact-tie fallback without redrawing', () => {
        const first = player('first'); const second = player('second'); const g = game([first, second]); const phase = subject(GamblingPhase, g); phase.lowballPot = 2;
        g.resolveTiebreaker.and.returnValue({winner: second}); expect(phase.findWinner()).toEqual({player: second, onTiebreaker: true});
        g.resolveTiebreaker.and.returnValue('exact tie'); expect(phase.findWinner()).toEqual({player: undefined, onTiebreaker: true}); phase.determineWinner();
        expect(g.setFirstPlayer).toHaveBeenCalledWith(first); expect(g.addAlert).toHaveBeenCalledWith('danger', 'The result was exact tie. Setting {0} as winner', first);
    });
    it('preserves the single-player result identity and its self-reference mutation', () => {
        const p = player('solo'); const g = game([p]); const phase = subject(GamblingPhase, g); phase.lowballPot = 1;
        expect(phase.findWinner()).toBe(p); expect(p.player).toBeUndefined(); phase.determineWinner(); expect(p.player).toBe(p);
        expect(g.setFirstPlayer).toHaveBeenCalledWith(p); expect(p.modifyGhostRock).toHaveBeenCalledWith(1);
    });
    it('restores persistent rank modifiers after lowball', () => {
        const p = player('one'); subject(GamblingPhase, game([p])).resetModifiers(); expect(p.rankModifier).toBe(1);
    });
    it('receives production and clears the upkeep debt exactly once', () => {
        const p = player('one', {debtor: true}); const phase = subject(UpkeepPhase, game([p])); phase.receiveProduction();
        expect(p.ghostrock).toBe(6); expect(p.debtor).toBe(false); phase.receiveProduction(); expect(p.ghostrock).toBe(9);
    });
    it('checks control against every opponent and resolves simultaneous winners by control', () => {
        const first = player('first', {getTotalControl: () => 4, getTotalInfluence: () => 1}); const second = player('second', {getTotalControl: () => 3, getTotalInfluence: () => 1});
        const g = game([first, second]); subject(SundownPhase, g).checkWinCondition();
        expect(g.recordWinner).toHaveBeenCalledWith(first, 'Control points greater than influence on tiebreaker'); expect(g.recordWinner.calls.count()).toBe(1); expect(g.raiseEvent).toHaveBeenCalledWith('onSundownAfterVictoryCheck');
    });
    it('does not declare a sundown winner for a single player or a simultaneous control tie', () => {
        const first = player('first', {getTotalControl: () => 4}); const second = player('second', {getTotalControl: () => 4});
        const g = game([first, second]); subject(SundownPhase, g).checkWinCondition(); expect(g.recordWinner).not.toHaveBeenCalled();
        const solo = game([first]); subject(SundownPhase, solo).checkWinCondition(); expect(solo.recordWinner).not.toHaveBeenCalled();
    });
    it('refills nightfall hands before the refill event and respects unboot restrictions', () => {
        const free = {options: {contains: () => false}}; const restricted = {options: {contains: () => true}};
        const p = player('one', {cardsInPlay: [free, restricted]}); const g = game([p]); const phase = subject(NightfallPhase, g);
        phase.nightfallRedraw(); expect(p.redrawToHandSize).toHaveBeenCalledWith('nightfall'); expect(g.raiseEvent).toHaveBeenCalledWith('onAfterHandRefill', {player: p});
        phase.unbootCards(); expect(p.unbootCard).toHaveBeenCalledWith(free); expect(p.unbootCard.calls.count()).toBe(1);
    });
});
