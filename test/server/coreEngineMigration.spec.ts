import Game = require('../../server/game/game.js');
import Player = require('../../server/game/player.js');
import DudeCard = require('../../server/game/dudecard.js');
import GoodsCard = require('../../server/game/goodscard.js');
import TechniqueCard = require('../../server/game/techniquecard.js');
import Shootout = require('../../server/game/gamesteps/shootout.js');
import GameActions = require('../../server/game/GameActions/index.js');
import NullEvent = require('../../server/game/NullEvent.js');
import PhaseNames = require('../../server/game/Constants/PhaseNames.js');
import {isWorkerMessage} from '../../server/communication/validation.js';

function fixture() {
    const game = new Game({id: 'core-test', name: 'Core test', owner: {username: 'Alice'}, players: {
        Alice: {id: 'alice', user: {username: 'Alice', settings: {}}},
        Bob: {id: 'bob', user: {username: 'Bob', settings: {}}}
    }});
    const [alice, bob] = game.getPlayers();
    for(const player of [alice, bob]) {
        player.deck = {outfit: {title: `${player.name} home`, wealth: 5, production: 1}};
        player.initialise();
    }
    const leader = new DudeCard(alice, {title: 'Leader', type_code: 'dude', cost: 2, influence: 1, bullets: 1});
    const mark = new DudeCard(bob, {title: 'Mark', type_code: 'dude', cost: 2, influence: 1, bullets: 1});
    for(const card of [leader, mark]) {
        card.gamelocation = 'townsquare';
        card.location = 'play area';
        card.controller.cardsInPlay.push(card);
        card.controller.allCards?.push(card);
    }
    game.allCards = [alice.requireOutfit(), bob.requireOutfit(), leader, mark];
    game.currentPhase = PhaseNames.HighNoon;
    game.round = 1;
    return {game, alice, bob, leader, mark};
}

describe('Core Game and Player migration', () => {
    it('keeps physical participant identities and excludes spectators', () => {
        const {game, alice, bob} = fixture();
        game.watch('watcher', {username: 'Watcher', settings: {}});
        expect(game.getPlayers()).toEqual([alice, bob]);
        expect(game.getPlayerByName('Alice')).toBe(alice);
        expect(game.getPlayerByName('Watcher')).toBeUndefined();
    });

    it('uses real arrays for additional piles and removes cards by identity', () => {
        const {alice, leader} = fixture();
        alice.createAdditionalPile('removed from game');
        alice.placeCardInPile({card: leader, location: 'removed from game'});
        expect(Array.isArray(alice.additionalPiles['removed from game'].cards)).toBe(true);
        expect(alice.getSourceList('removed from game')).toEqual([leader]);
        alice.removeCardFromPile(leader);
        expect(alice.getSourceList('removed from game')).toEqual([]);
    });

    it('passes a scalar card to a completed move callback', () => {
        const {alice} = fixture();
        const card = new GoodsCard(alice, {title: 'Goods', type_code: 'goods'});
        card.location = 'hand';
        alice.hand.push(card);
        const moved = jasmine.createSpy('moved');
        alice.moveCard(card, 'discard pile', {}, moved);
        expect(moved.calls.count()).toBe(1);
        expect(moved).toHaveBeenCalledWith(card);
        expect(alice.hand).toEqual([]);
        expect(alice.discardPile).toEqual([card]);
    });

    it('draws across a discard reshuffle while preserving card identity and order', () => {
        const {alice} = fixture();
        const first = new GoodsCard(alice, {title: 'First', type_code: 'goods'});
        const second = new GoodsCard(alice, {title: 'Second', type_code: 'goods'});
        first.location = 'draw deck'; second.location = 'discard pile';
        alice.drawDeck = [first]; alice.discardPile = [second];
        alice.shuffleArray = cards => cards;
        const drawn = alice.drawDeckAction(2, card => alice.moveCard(card, 'hand'));
        expect(drawn).toEqual([first, second]);
        expect(alice.hand).toEqual([first, second]);
    });

    it('serializes the evaluated hand rank', () => {
        const {alice} = fixture();
        if(!alice.handResult) {
            throw new Error('Expected an initialized hand');
        }
        alice.handResult.handRank = {...alice.requireHandRank(), rank: 5};
        expect(alice.getState(alice).handRank).toBe(5);
    });

    it('simulates sundown without changing live phases or card game references', () => {
        const {game, leader} = fixture();
        const simulated = game.simulateSundown();
        expect(simulated).not.toBe(game);
        expect(simulated.currentPhase).toBe(PhaseNames.Sundown);
        expect(game.currentPhase).toBe(PhaseNames.HighNoon);
        expect(leader.game).toBe(game);
    });

    it('restores live card references when a sundown simulation throws', () => {
        const {game, leader} = fixture();
        const cloned = game.clone();
        spyOn(cloned.effectEngine, 'reapplyStateDependentEffects').and.throwError('simulation failed');
        expect(() => game.simulateSundown(cloned)).toThrowError('simulation failed');
        expect(leader.game).toBe(game);
        expect(game.currentPhase).toBe(PhaseNames.HighNoon);
    });

    it('restores live card references when shootout cleanup throws', () => {
        const {game, leader, mark} = fixture();
        game.shootout = new Shootout(game, PhaseNames.HighNoon, leader, mark, {isSimulation: true});
        const cloned = game.clone();
        spyOn(cloned.effectEngine, 'onShootoutRoundFinished').and.throwError('cleanup failed');
        expect(() => game.simulateEndOfShootout(cloned)).toThrowError('cleanup failed');
        expect(leader.game).toBe(game);
        expect(game.shootout).not.toBeNull();
    });

    it('creates a shootout simulation with actual cloned participants and a play window', () => {
        const {game, leader} = fixture();
        const simulated = game.simulateShootout('shootout plays', 'townsquare');
        expect(simulated?.currentPhase).toBe(PhaseNames.Shootout);
        const clonedLeader = simulated?.findCardInPlayByUuid(leader.uuid);
        if(!(clonedLeader instanceof DudeCard)) {
            throw new Error('Expected the cloned leader');
        }
        expect(simulated?.shootout?.leader).toBe(clonedLeader);
        expect(simulated?.shootout?.gamelocation).toBe('townsquare');
        expect(simulated?.currentPlayWindow?.name).toBe('shootout plays');
        expect(game.shootout).toBeNull();
        expect(leader.game).toBe(game);
    });

    it('restores references when starting a shootout simulation throws', () => {
        const {game, leader} = fixture();
        const cloned = game.clone();
        spyOn(game, 'clone').and.returnValue(cloned);
        spyOn(cloned.effectEngine, 'reapplyStateDependentEffects').and.throwError('shootout failed');
        expect(() => game.simulateShootout('shootout plays', 'townsquare')).toThrowError('shootout failed');
        expect(leader.game).toBe(game);
    });

    it('evaluates dynamic Kung Fu action restrictions with the live context', () => {
        const {game, alice, leader} = fixture();
        const source = new TechniqueCard(alice, {title: 'Technique', type_code: 'action', keywords: 'Technique'});
        const action = jasmine.createSpy('restriction').and.returnValue('boot');
        spyOn(leader, 'canPerformTechnique').and.returnValue(true);
        spyOn(leader, 'allowGameAction').and.returnValue(false);
        const context = {player: alice, source, ability: {actionContext: {gameAction: action}, playTypePlayed: () => 'noon' as const}};
        expect(game.getAvailableKfDudes(context)).toEqual([]);
        expect(action).toHaveBeenCalledWith(leader, context);
        expect(leader.allowGameAction).toHaveBeenCalledWith('boot', context);
    });

    it('preserves legacy printed-X score concatenation', () => {
        const {game, alice} = fixture();
        const x = new GoodsCard(alice, {type_code: 'goods', cost: 'X'});
        const three = new GoodsCard(alice, {type_code: 'goods', cost: 3});
        alice.cardsInPlay = [x, three]; alice.ghostrock = 4; game.round = 2;
        const score = alice.braggingRightsScore();
        expect(score).not.toBe(0);
        if(score === 0) {
            throw new Error('Expected a two-player score');
        }
        expect(score.totalCost).toBe('0X3');
        expect(score.finalScore).toBe('00X3200-10');
    });

    it('accepts the real printed-X Solo score at the worker save boundary', () => {
        const {game, alice} = fixture();
        alice.cardsInPlay = [new GoodsCard(alice, {type_code: 'goods', cost: 'X'})];
        game.soloScore = alice.braggingRightsScore();
        const save: unknown = JSON.parse(JSON.stringify(game.getSaveState()));
        expect(isWorkerMessage({command: 'GAMEWIN', arg: {game: save}})).toBe(true);
        expect(isWorkerMessage({command: 'GAMEWIN', arg: {game: {...game.getSaveState(), soloScore: {
            totalCost: {}, ghostRock: 0, oppDead: 0, myDead: 0, numOfDays: 1, finalScore: 0
        }}}})).toBe(false);
    });

    it('keeps unsupported manual stats from creating player fields', () => {
        const {game, alice} = fixture();
        game.changeStat('Alice', '__proto__', 1);
        expect(Object.getPrototypeOf(alice)).toBe(Player.prototype);
        game.changeStat('Alice', 'ghostrock', 2);
        expect(alice.ghostrock).toBe(7);
    });

    it('does not execute continuations when an action cannot change game state', () => {
        const {game, leader} = fixture();
        leader.booted = true;
        const result = game.resolveGameAction(GameActions.bootCard({card: leader}));
        const callback = jasmine.createSpy('callback');
        result.thenExecute(callback);
        expect(result instanceof NullEvent).toBe(true);
        expect(callback).not.toHaveBeenCalled();
    });
});
