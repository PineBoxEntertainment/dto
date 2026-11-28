import {spiedGame, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../helpers/spies.js';
import {reaction, reactionContext} from '../helpers/reaction.js';
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
interface Fixture {
    players: WithSpies<Player, 'isTimerEnabled' | 'disableTimerForRound'>[];
    game: WithSpies<Game, 'emit' | 'resolveAbility' | 'promptForSelect' | 'promptWithMenu' | 'openReactionBeforeWindowForAttachedEvents' | 'getPlayersInFirstPlayerOrder' | 'getFirstPlayer'>;
    event: Event;
}
import Event = require('../../server/game/event.js');
import SimultaneousEvents = require('../../server/game/SimultaneousEvents.js');
import BaseWindow = require('../../server/game/gamesteps/BaseAbilityWindow.js');
import ReactionWindow = require('../../server/game/gamesteps/TriggeredAbilityWindow.js');
import TraitWindow = require('../../server/game/gamesteps/TraitTriggeredAbilityWindow.js');

describe('Ability window migration compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['emit', 'resolveAbility', 'promptForSelect', 'promptWithMenu', 'openReactionBeforeWindowForAttachedEvents', 'getPlayersInFirstPlayerOrder', 'getFirstPlayer']);
        this.players = ['first', 'second', 'third'].map(name => spyMethods(playerFixture(this.game, name), ['isTimerEnabled', 'disableTimerForRound']));
        for(const player of this.players) {
            this.game.playersAndSpectators[player.name] = player;
        }
        this.game.getPlayersInFirstPlayerOrder.and.callFake(() => this.players);
        this.game.getFirstPlayer.and.callFake(() => this.players[0]);
        this.event = new Event('custom', {});
    });

    it('aggregates only ace and discard events in first-seen name order', function(this: Fixture) {
        const first = new Event('onCardDiscarded', {});
        const second = new Event('onCardAced', {});
        const third = new Event('onCardDiscarded', {});
        const group = new SimultaneousEvents();
        [first, this.event, second, third].forEach(event => group.addChildEvent(event));
        const window = new BaseWindow(this.game, {event: group, abilityType: 'reaction'});
        expect(window.aggregateEvents.map(event => event.name)).toEqual(['onCardDiscarded:aggregate', 'onCardAced:aggregate']);
        expect(window.aggregateEvents[0].events).toEqual([first, third]);
        expect(window.aggregateEvents[1].events).toEqual([second]);
    });

    it('does not reopen attached-event windows after cancellation', function(this: Fixture) {
        this.event.thenAttachEvent(new Event('attached', {}));
        this.event.cancel();
        const window = new BaseWindow(this.game, {event: this.event, abilityType: 'reaction'});
        expect(window.hasAttachedEvents()).toBe(false);
        window.openWindowForAttachedEvents();
        expect(this.game.openReactionBeforeWindowForAttachedEvents).not.toHaveBeenCalled();
    });

    it('restores the complete player order after choosing an ability', function(this: Fixture) {
        const window = new ReactionWindow(this.game, {event: this.event, abilityType: 'reaction'});
        const card = cardFixture(this.players[1]);
        const ability = reaction(this.game, card);
        const context = reactionContext(this.game, this.players[1], card, ability, this.event);
        window.players = [this.players[1]];
        window.chooseAbility({id: 'fixture', ability, card, context, player: this.players[1]});
        expect(window.players).toEqual([this.players[2], this.players[0], this.players[1]]);
        expect(this.game.resolveAbility).toHaveBeenCalledWith(ability, context);
    });

    it('offers the timer prompt once even when no scripted reaction is available', function(this: Fixture) {
        this.players = [this.players[0]];
        const player = this.players[0];
        const card = cardFixture(player, {type_code: 'action'});
        spyOn(card, 'hasReactionFor').and.returnValue(true);
        player.hand = [card];
        player.allCards = [card];
        player.timerSettings = {actions: true};
        player.isTimerEnabled.and.returnValue(true);
        const window = new ReactionWindow(this.game, {event: this.event, abilityType: 'reaction'});
        expect(window.continue()).toBe(false);
        expect(this.game.promptForSelect).toHaveBeenCalledTimes(1);
        expect(window.forceReactPerPlayer[player.name]).toBe(false);
        expect(window.continue()).toBe(true);
    });

    it('disables the round timer and passes through the prompt command', function(this: Fixture) {
        const window = new ReactionWindow(this.game, {event: this.event, abilityType: 'reaction'});
        window.players = this.players.slice();
        window.promptPlayer(this.players[0]);
        const properties = this.game.promptForSelect.calls.mostRecent().args[1];
        expect(properties.onMenuCommand(this.players[0], 'passAndPauseForRound')).toBe(true);
        expect(this.players[0].disableTimerForRound).toHaveBeenCalled();
        expect(window.players).toEqual(this.players.slice(1));
    });

    it('builds targeting controls for initiated and scalar chosen targets', function(this: Fixture) {
        const source = {getShortSummary: () => ({title: 'source'})};
        const target = {getShortSummary: () => ({title: 'target'})};
        const group = new SimultaneousEvents();
        group.addChildEvent(new Event('onCardAbilityInitiated', {source, targets: [target]}));
        group.addChildEvent(new Event('onTargetsChosen', {ability: {card: source}, cards: target}));
        const window = new ReactionWindow(this.game, {event: group, abilityType: 'reaction'});
        expect(window.getAdditionalPromptControls()).toEqual([
            {type: 'targeting', source: {title: 'source'}, targets: [{title: 'target'}]},
            {type: 'targeting', source: {title: 'source'}, targets: [{title: 'target'}]}
        ]);
    });

    it('lets the opponent order traits when the first player has none', function(this: Fixture) {
        const window = new TraitWindow(this.game, {event: this.event, abilityType: 'traitreaction'});
        const player = this.players[1];
        window.abilityChoices = ['A', 'B'].map(title => {
            const card = cardFixture(player, {title});
            const ability = reaction(this.game, card);
            return {id: title, player, card, ability, context: reactionContext(this.game, player, card, ability, this.event)};
        });
        window.promptAbility();
        expect(this.game.promptWithMenu.calls.mostRecent().args[0]).toBe(player);
    });
});
