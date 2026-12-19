import EventEmitter = require('events');
import {defined} from '../helpers/assertions.js';
import type {ReactableEvent, ReactionTimerPlayer, WindowTitleCard} from '../../server/game/types/timers.js';
class TimerGame extends EventEmitter {
    useGameTimeLimit = true;
    addAlert = jasmine.createSpy('alert');
    timeExpired = jasmine.createSpy('expired');
}
interface Fixture {
    game: TimerGame;
    limit: TimeLimit<TimerGame>;
    event: ReactableEvent & {ability?: {playTypePlayed: jasmine.Spy
    }};
    reaction: jasmine.Spy; player: ReactionTimerPlayer<ReactableEvent>;
}
import TimeLimit = require('../../server/game/timeLimit');
import ReactTimer = require('../../server/game/gamesteps/ReactTimer');
import Titles = require('../../server/game/gamesteps/TriggeredAbilityWindowTitles');

describe('Game time-limit helper', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        jasmine.clock().install();
        jasmine.clock().mockDate(new Date('2026-01-01T00:00:00Z'));
        this.game = new TimerGame();
        this.limit = new TimeLimit(this.game);
    });
    afterEach(function(this: Fixture) {
        jasmine.clock().uninstall();
    });
    it('starts on setup, expires once, and clears the interval on the following tick', function(this: Fixture) {
        this.limit.initialiseTimeLimit('whenSetupFinished', 1 / 60);
        expect(this.limit.timeLimitStarted).toBe(false);
        this.game.emit('onSetupFinished');
        const timer = this.limit.timer;
        this.game.emit('onSetupFinished');
        expect(this.limit.timer).toBe(timer);
        jasmine.clock().tick(1000);
        expect(this.limit.isTimeLimitReached).toBe(true);
        expect(this.limit.timeLimitStarted).toBe(false);
        expect(this.game.timeExpired.calls.count()).toBe(1);
        jasmine.clock().tick(1000);
        expect(this.limit.timer).toBeUndefined();
        expect(this.game.timeExpired.calls.count()).toBe(1);
    });
    it('starts only on the first revealed-hand event and accepts stored numeric strings', function(this: Fixture) {
        this.limit.initialiseTimeLimit('whenFirstLowballRevealed', '25');
        this.game.emit('onSetupFinished');
        expect(this.limit.timeLimitStarted).toBe(false);
        this.game.emit('onDrawHandsRevealed');
        expect(this.limit.timeLimitStarted).toBe(true);
        expect(this.limit.timeLimitInSeconds).toBe(1500);
        expect(this.game.listenerCount('onDrawHandsRevealed')).toBe(0);
    });
    it('extends the limit by the paused seconds', function(this: Fixture) {
        this.limit.initialiseTimeLimit('whenSetupFinished', 1 / 60);
        this.game.emit('onSetupFinished');
        this.limit.togglePauseTimer();
        jasmine.clock().tick(1000);
        expect(this.limit.pausedSeconds).toBe(1);
        expect(this.game.timeExpired).not.toHaveBeenCalled();
        this.limit.togglePauseTimer();
        jasmine.clock().tick(1000);
        expect(this.game.timeExpired.calls.count()).toBe(1);
    });
    it('does not expire a game whose time limit is disabled', function(this: Fixture) {
        this.limit.initialiseTimeLimit('whenSetupFinished', 1 / 60);
        this.game.useGameTimeLimit = false;
        this.game.emit('onSetupFinished');
        jasmine.clock().tick(2000);
        expect(this.limit.isTimeLimitReached).toBe(false);
        expect(this.game.timeExpired).not.toHaveBeenCalled();
    });
});

describe('Reaction timer eligibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.event = {name: 'onCardEntersPlay', cancelled: false, getConcurrentEvents: () => [this.event]};
        this.reaction = jasmine.createSpy('reaction').and.returnValue(true);
        this.player = {hand: [{}], timerSettings: {actions: true}, allCards: [{getType: () => 'action', hasReactionFor: this.reaction}], isTimerEnabled: () => true};
    });
    it('checks action reactions against the original concurrent-event root', function(this: Fixture) {
        const child = {name: this.event.name, cancelled: false, getConcurrentEvents: () => []};
        this.event.getConcurrentEvents = () => [child];
        expect(new ReactTimer(this.event, 'reaction').isEnabled(this.player)).toBe(true);
        expect(this.reaction).toHaveBeenCalledWith(this.event, 'reaction');
    });
    it('ignores cancelled and differently named concurrent events', function(this: Fixture) {
        this.event.getConcurrentEvents = () => [{name: this.event.name, cancelled: true, getConcurrentEvents: () => []}, {name: 'other', cancelled: false, getConcurrentEvents: () => []}];
        expect(new ReactTimer(this.event, 'reaction').isEnabled(this.player)).toBe(false);
        expect(this.reaction).not.toHaveBeenCalled();
    });
    it('suppresses timers for an empty hand or no-timer flag', function(this: Fixture) {
        const timer = new ReactTimer(this.event, 'reaction');
        this.player.hand = [];
        expect(timer.isEnabled(this.player)).toBe(false);
        this.player.hand = [{}];
        this.player.noTimer = true;
        expect(timer.isEnabled(this.player)).toBe(false);
    });
    it('allows an opposing shootout ability timer and reads its play type once', function(this: Fixture) {
        this.event.name = 'onAbilityResolutionStarted';
        this.event.context = {player: {}};
        this.event.ability = {playTypePlayed: jasmine.createSpy('type').and.returnValue('resolution')};
        this.player.timerSettings = {shootoutAbilities: true};
        const timer = new ReactTimer(this.event, 'beforereaction');
        expect(timer.isEnabled(this.player)).toBe(true);
        expect(defined(this.event.ability).playTypePlayed.calls.count()).toBe(1);
        defined(this.event.context).player = this.player;
        expect(timer.isEnabled(this.player)).toBe(false);
    });
});

describe('Triggered window titles', function(this: Fixture) {
    it('formats card, phase, and movement descriptions', function(this: Fixture) {
        expect(Titles.getTitle('reaction', {name: 'onCardEntersPlay', card: {title: 'Jake'}})).toBe('Any reactions to Jake entering play?');
        expect(Titles.getTitle('beforereaction', {name: 'onPhaseStarted', phase: 'gambling'})).toBe('Any reactions to gambling phase starting?');
        const card: WindowTitleCard = {title: 'Jake', game: {findLocation: () => ({locationCard: {title: 'Deed'}})}};
        expect(Titles.getTitle('reaction', {name: 'onDudeMoved', card, target: 'uuid'})).toBe('Any reactions to Jake moving to Deed?');
        card.game.findLocation = () => undefined;
        expect(Titles.getTitle('reaction', {name: 'onDudeMoved', card, target: 'uuid'})).toBe('Any reactions to Jake moving?');
    });
    it('formats ordered traits, Grifter setup, and unknown event/type fallbacks', function(this: Fixture) {
        expect(Titles.getTitle('traitreaction', {name: 'onDrawHandsRevealed'})).toBe('Choose trait reaction order for draw hands being revealed');
        expect(Titles.getTitle('reaction', {name: 'onSetupFinished'})).toBe('Choose Grifter to resolve');
        expect(Titles.getTitle('traitreaction', {name: 'other'})).toBe('Choose trait reaction order');
        expect(Titles.getTitle('custom', {name: 'other'})).toBe('Any customs?');
    });
});
