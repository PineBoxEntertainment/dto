const NamePrompt = require('../../server/game/gamesteps/CardNamePrompt');
const ValuePrompt = require('../../server/game/gamesteps/valueprompt');
const DeckPrompt = require('../../server/game/gamesteps/DeckSearchPrompt');
const LocationPrompt = require('../../server/game/gamesteps/selectlocationprompt');
const RematchPrompt = require('../../server/game/gamesteps/RematchPrompt');

function game(player) {
    return Object.assign(jasmine.createSpyObj('game', ['promptWithMenu', 'promptForSelect', 'queueSimpleStep', 'addAlert', 'addMessage', 'rematch']), {
        isSolo: () => false, getPlayers: () => [player], getNumberOfPlayers: () => 1,
        allCards: [], townsquare: {locationCard: {title: 'Town Square'}},
        cardVisibility: jasmine.createSpyObj('visibility', ['addRule', 'removeRule'])
    });
}

describe('Specialized prompts', function() {
    it('names only catalog entries that satisfy the supplied condition', function() {
        const player = {};
        const match = jasmine.createSpy('match').and.callFake(data => data.code === 'allowed');
        const select = jasmine.createSpy('select');
        const testGame = game(player);
        testGame.cardData = {one: {name: 'Allowed', code: 'allowed'}, two: {name: 'Other', code: 'other'}};
        const prompt = new NamePrompt(testGame, {player, match, onSelect: select});
        prompt.continue();
        expect(testGame.promptWithMenu.calls.mostRecent().args[2].activePrompt.controls[0].method).toBe('handleSelectCardName');
        expect(prompt.handleSelectCardName(player, 'Unknown')).toBe(false);
        expect(prompt.handleSelectCardName(player, 'Other')).toBe(false);
        expect(prompt.handleSelectCardName(player, 'Allowed')).toBe(true);
        expect(select).toHaveBeenCalledWith(player, 'Allowed');
    });

    it('handles an empty card name with a custom cancel handler or the default alert', function() {
        const player = {};
        const testGame = game(player);
        testGame.cardData = [];
        const cancel = jasmine.createSpy('cancel');
        const first = new NamePrompt(testGame, {player, onSelect: () => true, onCancel: cancel});
        expect(first.handleSelectCardName(player, '')).toBe(true);
        expect(cancel).toHaveBeenCalled();
        const second = new NamePrompt(testGame, {player, onSelect: () => true, source: {title: 'Source'}});
        second.handleSelectCardName(player, null);
        expect(testGame.addAlert).toHaveBeenCalledWith('warning', '{0} does not name a card for {1}', player, second.source);
    });

    it('preserves numeric value buttons, face labels, and callback receiver identity', function() {
        const player = {};
        const testGame = game(player);
        const context = {chosen: [], select(owner, value) {
            this.chosen.push([owner, value]); 
        }};
        const prompt = new ValuePrompt(testGame, player, 'Pick', 'select', context, null);
        expect(prompt.getButtons(player)[2].text).toBe(8);
        prompt.onMenuCommand(player, 'setMax');
        expect(prompt.getValueText()).toBe('K');
        prompt.onMenuCommand(player, 'setMin');
        expect(prompt.getValueText()).toBe('A');
        prompt.onMenuCommand(player, 'setMore');
        prompt.onMenuCommand(player, 'returnValue');
        expect(context.chosen).toEqual([[player, 2]]);
        expect(prompt.isComplete()).toBe(true);
    });

    it('lets a human choose a value for the automaton while passing the automaton to the callback', function() {
        const human = {};
        const automaton = {name: 'Solo', getOpponent: () => human};
        const testGame = game(human);
        testGame.automaton = automaton;
        testGame.isSolo = () => true;
        const context = {select: jasmine.createSpy('select')};
        const condition = jasmine.createSpy('condition').and.returnValue(false);
        const prompt = new ValuePrompt(testGame, automaton, 'Pick', 'select', context, null, condition);
        expect(prompt.activeCondition(human)).toBe(true);
        expect(prompt.activePrompt(human).promptInfo).toEqual({type: 'info', message: 'Solo'});
        expect(condition).toHaveBeenCalledWith(automaton, 8);
        prompt.onMenuCommand(human, 'returnValue');
        expect(context.select).toHaveBeenCalledWith(automaton, 8);
    });

    it('rejects value changes from another human player', function() {
        const player = {};
        const prompt = new ValuePrompt(game(player), player, 'Pick', 'select', {select: () => true}, null);
        expect(prompt.onMenuCommand({}, 'setMax')).toBe(false);
        expect(prompt.currentValue).toBe(8);
    });

    it('reveals a searched deck only to its owner and shuffles after prompt resolution', function() {
        const player = jasmine.createSpyObj('player', ['searchDrawDeck', 'shuffleDrawDeck']);
        const card = {location: 'draw deck', getType: () => 'dude', controller: {equals: other => other === player}};
        player.searchDrawDeck.and.returnValue([card]);
        const testGame = game(player);
        const select = jasmine.createSpy('select');
        const cancel = jasmine.createSpy('cancel');
        const prompt = new DeckPrompt(testGame, player, {cardType: 'dude', numToSelect: 2, onSelect: select, onCancel: cancel});
        prompt.continue();
        const selection = testGame.promptForSelect.calls.mostRecent().args[1];
        expect(Object.keys(selection.context)).toEqual(['selectedCards']);
        expect(selection.mode).toBe('upTo');
        expect(selection.numCards).toBe(2);
        expect(selection.cardCondition(card, selection.context)).toBe(true);
        expect(prompt.revealDrawDeckCards(card, player)).toBe(true);
        expect(prompt.revealDrawDeckCards(card, {})).toBe(false);
        expect(selection.onSelect(player, [card])).toBe(true);
        expect(select).toHaveBeenCalledWith(player, [card]);
        expect(selection.onCancel(player)).toBe(true);
        expect(cancel).toHaveBeenCalledWith(player, undefined);
        testGame.queueSimpleStep.calls.mostRecent().args[0]();
        expect(player.shuffleDrawDeck).toHaveBeenCalled();
        expect(testGame.cardVisibility.removeRule).toHaveBeenCalledWith(testGame.cardVisibility.addRule.calls.mostRecent().args[0]);
    });

    it('searches only the requested top cards and includes matching owned extra locations', function() {
        const player = jasmine.createSpyObj('player', ['searchDrawDeck', 'shuffleDrawDeck']);
        const card = {location: 'discard pile', getType: () => 'dude', controller: {equals: other => other === player}};
        player.searchDrawDeck.and.returnValue([]);
        const prompt = new DeckPrompt(game(player), player, {numCards: 3, additionalLocations: ['discard pile']});
        prompt.continue();
        expect(player.searchDrawDeck.calls.first().args[0]).toBe(3);
        expect(prompt.inAdditionalLocation(card)).toBe(true);
        expect(prompt.revealDrawDeckCards(card, player)).toBe(false);
    });

    it('adds Town Square and passes the actual location card to selection', function() {
        const player = jasmine.createSpyObj('player', ['clearSelectedCards', 'clearSelectableCards', 'setSelectedCards', 'getOpponent']);
        const testGame = game(player);
        const select = jasmine.createSpy('select').and.returnValue(true);
        const condition = jasmine.createSpy('condition').and.returnValue(true);
        const prompt = new LocationPrompt(testGame, player, {cardCondition: condition, onSelect: select});
        expect(condition).toHaveBeenCalledWith(testGame.townsquare.locationCard);
        expect(prompt.properties.additionalButtons).toContain({text: 'Town Square', arg: 'townsquare'});
        prompt.onMenuCommand(player, 'townsquare');
        expect(select).toHaveBeenCalledWith(player, testGame.townsquare.locationCard);
    });

    it('excludes Town Square when its matcher condition rejects it', function() {
        const player = jasmine.createSpyObj('player', ['clearSelectedCards', 'clearSelectableCards', 'setSelectedCards', 'getOpponent']);
        const prompt = new LocationPrompt(game(player), player, {cardCondition: {condition: () => false}});
        expect(prompt.properties.additionalButtons).toEqual([]);
        expect(prompt.onMenuCommand({}, 'townsquare')).toBe(false);
    });

    it('starts a rematch after every player agrees', function() {
        const player = {name: 'Alice'};
        const other = {name: 'Bob'};
        const testGame = game(player);
        testGame.getPlayers = () => [player, other];
        const prompt = new RematchPrompt(testGame, player);
        expect(prompt.isComplete()).toBe(false);
        prompt.onMenuCommand(other, 'yes');
        expect(prompt.isComplete()).toBe(true);
        prompt.onCompleted();
        expect(testGame.rematch).toHaveBeenCalled();
    });

    it('cancels a rematch when a player declines', function() {
        const player = {name: 'Alice'};
        const other = {name: 'Bob'};
        const testGame = game(player);
        testGame.getPlayers = () => [player, other];
        const prompt = new RematchPrompt(testGame, player);
        prompt.onMenuCommand(other, 'no');
        expect(prompt.isComplete()).toBe(true);
        prompt.onCompleted();
        expect(testGame.rematch).not.toHaveBeenCalled();
    });
});
