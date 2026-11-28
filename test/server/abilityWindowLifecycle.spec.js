const Event = require('../../server/game/event.js');
const SimultaneousEvents = require('../../server/game/SimultaneousEvents.js');
const BaseWindow = require('../../server/game/gamesteps/BaseAbilityWindow.js');
const ReactionWindow = require('../../server/game/gamesteps/TriggeredAbilityWindow.js');
const TraitWindow = require('../../server/game/gamesteps/TraitTriggeredAbilityWindow.js');

describe('Ability window migration compatibility', function() {
    beforeEach(function() {
        this.players = ['first', 'second', 'third'].map(name => ({name,
            isTimerEnabled: () => false, disableTimerForRound: jasmine.createSpy('disableTimer')}));
        this.game = jasmine.createSpyObj('game', ['emit', 'resolveAbility', 'promptForSelect',
            'promptWithMenu', 'openReactionBeforeWindowForAttachedEvents']);
        this.game.getPlayersInFirstPlayerOrder = () => this.players;
        this.game.getFirstPlayer = () => this.players[0];
        this.players[0].getOpponent = () => this.players[1];
        this.event = new Event('custom', {});
    });

    it('aggregates only ace and discard events in first-seen name order', function() {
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

    it('does not reopen attached-event windows after cancellation', function() {
        this.event.thenAttachEvent(new Event('attached', {}));
        this.event.cancel();
        const window = new BaseWindow(this.game, {event: this.event, abilityType: 'reaction'});
        expect(window.hasAttachedEvents()).toBe(false);
        window.openWindowForAttachedEvents();
        expect(this.game.openReactionBeforeWindowForAttachedEvents).not.toHaveBeenCalled();
    });

    it('restores the complete player order after choosing an ability', function() {
        const window = new ReactionWindow(this.game, {event: this.event, abilityType: 'reaction'});
        const ability = {};
        const context = {player: this.players[1], event: this.event};
        window.players = [this.players[1]];
        window.chooseAbility({ability, context, player: this.players[1]});
        expect(window.players).toEqual([this.players[2], this.players[0], this.players[1]]);
        expect(this.game.resolveAbility).toHaveBeenCalledWith(ability, context);
    });

    it('offers the timer prompt once even when no scripted reaction is available', function() {
        this.players = [this.players[0]];
        const player = this.players[0];
        Object.assign(player, {hand: [{}], allCards: [{getType: () => 'action', hasReactionFor: () => true}],
            timerSettings: {actions: true}, isTimerEnabled: () => true});
        const window = new ReactionWindow(this.game, {event: this.event, abilityType: 'reaction'});
        expect(window.continue()).toBe(false);
        expect(this.game.promptForSelect).toHaveBeenCalledTimes(1);
        expect(window.forceReactPerPlayer[player.name]).toBe(false);
        expect(window.continue()).toBe(true);
    });

    it('disables the round timer and passes through the prompt command', function() {
        const window = new ReactionWindow(this.game, {event: this.event, abilityType: 'reaction'});
        window.players = this.players.slice();
        window.promptPlayer(this.players[0]);
        const properties = this.game.promptForSelect.calls.mostRecent().args[1];
        expect(properties.onMenuCommand(this.players[0], 'passAndPauseForRound')).toBe(true);
        expect(this.players[0].disableTimerForRound).toHaveBeenCalled();
        expect(window.players).toEqual(this.players.slice(1));
    });

    it('builds targeting controls for initiated and scalar chosen targets', function() {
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

    it('lets the opponent order traits when the first player has none', function() {
        const window = new TraitWindow(this.game, {event: this.event, abilityType: 'traitreaction'});
        const player = this.players[1];
        window.abilityChoices = [{id: 'a', player, card: {title: 'A'}}, {id: 'b', player, card: {title: 'B'}}];
        window.promptAbility();
        expect(this.game.promptWithMenu.calls.mostRecent().args[0]).toBe(player);
    });
});
